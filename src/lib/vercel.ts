import { z } from "zod";

export const publicationSchema = z.object({
  deployment_id: z.string().nullable(), team_id: z.string().nullable(), project_name: z.string(),
  state: z.enum(["UPLOADING", "QUEUED", "INITIALIZING", "BUILDING", "READY", "ERROR", "CANCELED"]),
  url: z.string().nullable(), published_url: z.string().nullable(), error_message: z.string().nullable(), updated_at: z.string(),
});
export type VercelPublication = z.infer<typeof publicationSchema>;
export const activePublication = (state: string) => ["UPLOADING", "QUEUED", "INITIALIZING", "BUILDING"].includes(state);

export function vercelSiteUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /^[a-z0-9-]+\.vercel\.app$/.test(url.hostname) && url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password && !url.port ? url.origin : null;
  } catch { return null; }
}

export function publishedSiteLink(lead: { vercel?: VercelPublication; outreachLinkType?: "preview" | "vercel" }, preview: string) {
  return lead.outreachLinkType === "vercel" ? vercelSiteUrl(lead.vercel?.published_url) ?? preview : preview;
}

export function requireVercelAccess(allowed: boolean) {
  if (!allowed) throw new Error("Questo account non è autorizzato a usare il collegamento Vercel.");
}