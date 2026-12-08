import { createHash } from "node:crypto";
import type { StockMedia } from "./site-preview";

/**
 * Pixabay (free key): max 100 requests/60s and results must be cached 24h; permanent hotlinking is not allowed,
 * so each sector's files are copied once into the private `stock-media` bucket (served by long-lived signed URLs) and reused forever (2 API calls per sector, ever).
 */
const BUCKET = "stock-media";
let windowStart = 0, used = 0;

async function api(path: string, key: string) {
  const now = Date.now();
  if (now - windowStart > 60_000) { windowStart = now; used = 0; }
  if (used >= 60) throw new Error("quota");
  used++;
  const res = await fetch(`https://pixabay.com/api/${path}&key=${encodeURIComponent(key)}`);
  if (!res.ok) { console.error(`Pixabay ${path.split("?")[0]} failed [${res.status}]: ${(await res.text()).slice(0, 200)}`); throw new Error(`pixabay ${res.status}`); }
  return res.json() as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export async function stockFor(q: string, key: string): Promise<StockMedia> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const dir = createHash("sha1").update(q).digest("hex").slice(0, 16);
  const store = supabaseAdmin.storage.from(BUCKET);
  const pub = async (p: string) => {
    const { data, error } = await store.createSignedUrl(p, 5 * 365 * 24 * 3600);
    if (error || !data) throw error ?? new Error("sign failed");
    return data.signedUrl;
  };
  const saved = await store.download(`${dir}/meta.json`);
  if (saved.data) return JSON.parse(await saved.data.text()) as StockMedia;

  const enc = encodeURIComponent(q);
  const [p, v] = await Promise.allSettled([
    api(`?q=${enc}&image_type=photo&orientation=horizontal&safesearch=true&per_page=8&min_width=1200`, key),
    api(`videos/?q=${enc}&safesearch=true&per_page=5`, key),
  ]);
  const copy = async (url: string, path: string, type: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`download ${r.status}`);
    const { error } = await store.upload(path, await r.arrayBuffer(), { contentType: type, upsert: true });
    if (error) throw error;
    return await pub(path);
  };
  const hits = p.status === "fulfilled" ? (p.value.hits ?? []).slice(0, 6) : [];
  const photos = (await Promise.allSettled(hits.map(async (h: any, i: number) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    src: await copy(String(h.largeImageURL), `${dir}/p${i}.jpg`, "image/jpeg"), by: String(h.user ?? "Pixabay"), url: String(h.pageURL ?? "https://pixabay.com"),
  })))).flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  let video: StockMedia["video"];
  const vh = v.status === "fulfilled" ? (v.value.hits ?? []).find((h: any) => h.videos?.medium?.url && (h.videos.medium.size ?? 0) < 25e6) : null; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (vh) {
    try {
      const src = await copy(String(vh.videos.medium.url), `${dir}/hero.mp4`, "video/mp4");
      const poster = vh.videos.medium.thumbnail ? await copy(String(vh.videos.medium.thumbnail), `${dir}/hero.jpg`, "image/jpeg") : photos[0]?.src ?? "";
      video = { src, poster, by: String(vh.user ?? "Pixabay"), url: String(vh.pageURL ?? "https://pixabay.com") };
    } catch (e) { console.error("Pixabay video copy failed", e); }
  }
  if (!photos.length && !video) throw new Error("no results");
  const out: StockMedia = { q, photos, ...(video ? { video } : {}) };
  await store.upload(`${dir}/meta.json`, JSON.stringify(out), { contentType: "application/json", upsert: true });
  return out;
}
