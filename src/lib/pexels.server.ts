import type { StockMedia } from "./site-preview";

// Free plan: 200 requests/hour, 20,000/month. Each sector costs 2 requests and is cached 7 days per worker.
const TTL = 7 * 24 * 3600_000;
const HOURLY_CAP = 150;
const cache = new Map<string, { at: number; v: StockMedia }>();
let windowStart = 0, used = 0;

async function call(path: string, key: string) {
  const now = Date.now();
  if (now - windowStart > 3600_000) { windowStart = now; used = 0; }
  if (used >= HOURLY_CAP) throw new Error("quota");
  used++;
  const res = await fetch(`https://api.pexels.com${path}`, { headers: { Authorization: key } });
  if (!res.ok) { console.error(`Pexels ${path} failed [${res.status}]: ${(await res.text()).slice(0, 300)}`); throw new Error(`pexels ${res.status}`); }
  return res.json() as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export async function stockFor(q: string, key: string): Promise<StockMedia> {
  const hit = cache.get(q);
  if (hit && Date.now() - hit.at < TTL) return hit.v;
  const enc = encodeURIComponent(q);
  const [p, v] = await Promise.allSettled([
    call(`/v1/search?query=${enc}&per_page=8&orientation=landscape`, key),
    call(`/videos/search?query=${enc}&per_page=6&orientation=landscape&size=medium`, key),
  ]);
  const photos = p.status === "fulfilled" ? (p.value.photos ?? []).slice(0, 8).map((x: any) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    src: String(x.src?.large2x ?? x.src?.large ?? ""), by: String(x.photographer ?? "Pexels"), url: String(x.url ?? "https://www.pexels.com"),
  })).filter((x: { src: string }) => x.src.startsWith("https://images.pexels.com/")) : [];
  let video: StockMedia["video"];
  if (v.status === "fulfilled") {
    for (const it of v.value.videos ?? []) {
      // Prefer an HD mp4 no wider than 1920 px: sharp but light on phones.
      const files = (it.video_files ?? []).filter((f: any) => f.file_type === "video/mp4" && f.width && f.width <= 1920 && f.width >= 960) // eslint-disable-line @typescript-eslint/no-explicit-any
        .sort((a: any, b: any) => b.width - a.width); // eslint-disable-line @typescript-eslint/no-explicit-any
      if (files[0]?.link) { video = { src: String(files[0].link), poster: String(it.image ?? ""), by: String(it.user?.name ?? "Pexels"), url: String(it.url ?? "https://www.pexels.com") }; break; }
    }
  }
  if (!photos.length && !video) throw new Error("no results");
  const out: StockMedia = { q, photos, ...(video ? { video } : {}) };
  cache.set(q, { at: Date.now(), v: out });
  return out;
}
