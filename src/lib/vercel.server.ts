import { buildSiteArchive } from "./site-export";
import { encodePreview, previewFromLead } from "./site-preview";
import type { Lead } from "./leads-data";
import { vercelSiteUrl } from "./vercel";

export async function vercelRequest(path: string, init: RequestInit = {}) {
  const key = process.env['UDC_VERCEL_API_KEY'];
  const lovable = process.env['LOVABLE_API_KEY'];
  if (!key || !lovable) throw new Error("Vercel non è collegato a questo progetto.");
  const response = await fetch(`https://connector-gateway.lovable.dev/udc_vercel${path}`, {
    ...init, headers: { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key, ...init.headers },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    const json = await response.json().catch(() => null) as { error?: { code?: string; message?: string; resource?: string } } | null;
    const code = json?.error?.code?.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) ?? "request_failed";
    console.error("Vercel request failed", response.status, code, path.split("?")[0]);
    if (response.status === 403 && json?.error?.resource === "fileUpload") throw new Error("Vercel non autorizza il caricamento dei file (403). Verifica che il token e il tuo ruolo nel team consentano di creare pubblicazioni.");
    throw new Error(`Vercel ha rifiutato la richiesta (${response.status}, ${code}). Controlla il piano e i permessi del token.`);
  }
  return response;
}

export type DeploymentResponse = { id: string; url?: string; readyState?: string; alias?: string[]; errorMessage?: string; errorCode?: string };
export function deploymentPatch(value: DeploymentResponse) {
  const state = ["QUEUED", "INITIALIZING", "BUILDING", "READY", "ERROR", "CANCELED"].includes(value.readyState ?? "") ? value.readyState ?? "QUEUED" : "QUEUED";
  const url = vercelSiteUrl(`https://${value.url ?? ""}`);
  const alias = (value.alias ?? []).map(a => vercelSiteUrl(`https://${a}`)).find(Boolean);
  if (state === "READY" && !url && !alias) throw new Error("Vercel non ha restituito un indirizzo valido.");
  return { deployment_id: value.id, state, url, error_message: state === "ERROR" || state === "CANCELED" ? (value.errorCode ?? "Pubblicazione non riuscita. Controlla Vercel e riprova.") : null,
    ...(state === "READY" ? { published_url: alias ?? url } : {}), updated_at: new Date().toISOString() };
}

export async function uploadLeadSite(lead: Lead, origin: string, teamId: string | null) {
  const archive = await buildSiteArchive(lead.name, encodePreview(previewFromLead(lead)), origin);
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  const files: { file: string; sha: string; size: number }[] = [];
  for (const entry of Object.values(archive.files)) {
    if (entry.dir || entry.name === "README.md") continue;
    const bytes = await entry.async("uint8array");
    const buffer = new Uint8Array(bytes).buffer;
    const digest = await crypto.subtle.digest("SHA-1", buffer);
    const sha = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    await vercelRequest(`/v2/files${query}`, { method: "POST", headers: { "Content-Type": "application/octet-stream", "x-vercel-digest": sha, "Content-Length": String(bytes.byteLength) }, body: buffer });
    files.push({ file: entry.name, sha, size: bytes.byteLength });
  }
  return files;
}