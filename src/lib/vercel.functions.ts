import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { publicationSchema, activePublication, requireVercelAccess } from "./vercel";
import { vercelRequest, uploadLeadSite, deploymentPatch, type DeploymentResponse } from "./vercel.server";
import type { Lead } from "./leads-data";

const input = z.object({ leadId: z.string().trim().min(1).max(300) });

export const publishLeadOnVercel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((value) => input.parse(value))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: access, error: accessError } = await supabase.from("vercel_publish_access").select("user_id").eq("user_id", userId).maybeSingle();
    requireVercelAccess(!accessError && !!access);
    const { data: row, error } = await supabase.from("crm_leads").select("data").eq("user_id", userId).eq("lead_id", data.leadId).maybeSingle();
    if (error || !row) throw new Error("Lead non trovato nel tuo CRM.");
    const lead = row.data as unknown as Lead;
    if (!lead.name || !lead.category || lead.id !== data.leadId) throw new Error("I dati del lead non sono validi.");
    const { data: existing, error: readError } = await supabase.from("vercel_publications").select("*").eq("user_id", userId).eq("lead_id", data.leadId).maybeSingle();
    if (readError) throw new Error("Impossibile leggere la pubblicazione.");
    if (existing && activePublication(existing.state) && Date.now() - Date.parse(existing.updated_at) < 10 * 60_000) return publicationSchema.parse(existing);
    // The allowlist and ownership checks precede privileged writes; clients cannot forge READY URLs.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const slug = lead.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "sito";
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${userId}:${lead.id}`));
    const suffix = Array.from(new Uint8Array(digest).slice(0, 5), b => b.toString(16).padStart(2, "0")).join("");
    const projectName = existing?.project_name ?? `${slug}-${suffix}`;
    const lock = existing
      ? await supabaseAdmin.from("vercel_publications").update({ state: "UPLOADING", deployment_id: null, url: null, error_message: null, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("lead_id", data.leadId).eq("updated_at", existing.updated_at).select("lead_id")
      : await supabaseAdmin.from("vercel_publications").insert({ user_id: userId, lead_id: data.leadId, project_name: projectName }).select("lead_id");
    if (lock.error || !lock.data?.length) throw new Error("Pubblicazione già avviata: controlla lo stato tra qualche secondo.");
    try {
      const account = await (await vercelRequest("/v2/user")).json() as { user?: { defaultTeamId?: string } };
      const teamId = existing?.team_id ?? account.user?.defaultTeamId ?? null;
      const files = await uploadLeadSite(lead, new URL(getRequest().url).origin, teamId);
      const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
      const deployment = await (await vercelRequest(`/v13/deployments${query}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: projectName, target: "production", files, projectSettings: { framework: "vite", buildCommand: "npm run build", installCommand: "npm install", outputDirectory: "dist" } }),
      })).json() as DeploymentResponse;
      if (typeof deployment.id !== "string") throw new Error("Vercel non ha confermato la pubblicazione.");
      const { data: saved, error: saveError } = await supabaseAdmin.from("vercel_publications").update({ ...deploymentPatch(deployment), team_id: teamId }).eq("user_id", userId).eq("lead_id", data.leadId).select("*").single();
      if (saveError) throw new Error("Pubblicazione avviata, ma stato non salvato. Controlla Vercel prima di riprovare.");
      return publicationSchema.parse(saved);
    } catch (error) {
      await supabaseAdmin.from("vercel_publications").update({ state: "ERROR", error_message: error instanceof Error ? error.message : "Pubblicazione non riuscita.", updated_at: new Date().toISOString() }).eq("user_id", userId).eq("lead_id", data.leadId);
      throw error;
    }
  });

export const getVercelPublication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator((value) => input.parse(value))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("vercel_publications").select("*").eq("user_id", context.userId).eq("lead_id", data.leadId).maybeSingle();
    if (error) throw new Error("Impossibile leggere lo stato Vercel.");
    if (!row) return null;
    if (!activePublication(row.state)) return publicationSchema.parse(row);
    if (!row.deployment_id && Date.now() - Date.parse(row.updated_at) < 10 * 60_000) return publicationSchema.parse(row);
    const { data: access, error: accessError } = await context.supabase.from("vercel_publish_access").select("user_id").eq("user_id", context.userId).maybeSingle();
    requireVercelAccess(!accessError && !!access);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!row.deployment_id) {
      const { data: saved, error: saveError } = await supabaseAdmin.from("vercel_publications").update({ state: "ERROR", error_message: "Caricamento interrotto: puoi riprovare.", updated_at: new Date().toISOString() }).eq("user_id", context.userId).eq("lead_id", data.leadId).eq("updated_at", row.updated_at).select("*").single();
      if (saveError) return publicationSchema.parse(row);
      return publicationSchema.parse(saved);
    }
    const query = row.team_id ? `?teamId=${encodeURIComponent(row.team_id)}` : "";
    const deployment = await (await vercelRequest(`/v13/deployments/${encodeURIComponent(row.deployment_id)}${query}`)).json() as DeploymentResponse;
    if (deployment.id !== row.deployment_id) throw new Error("La pubblicazione Vercel non corrisponde al lead.");
    const { data: saved, error: saveError } = await supabaseAdmin.from("vercel_publications").update(deploymentPatch(deployment)).eq("user_id", context.userId).eq("lead_id", data.leadId).eq("deployment_id", row.deployment_id).select("*").single();
    if (saveError) throw new Error("Stato Vercel non salvato.");
    return publicationSchema.parse(saved);
  });