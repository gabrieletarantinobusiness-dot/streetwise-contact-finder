// Firecrawl rate-limits bursts with 429. Wait and retry (honouring Retry-After)
// instead of failing the whole contact lookup.
export async function firecrawlFetch(url: string, init: RequestInit, retries = 4): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, init);
    if (res.status !== 429 || attempt >= retries) return res;
    const after = Number(res.headers.get('retry-after'));
    const wait = Number.isFinite(after) && after > 0 ? Math.min(after * 1000, 15000) : 1500 * 2 ** attempt;
    await res.body?.cancel().catch(() => {});
    await new Promise((r) => setTimeout(r, wait + Math.random() * 500));
  }
}
