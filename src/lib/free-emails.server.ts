import { extractPublishedEmails, type FoundEmail } from './free-emails';

const UA = 'Mozilla/5.0 (compatible; LeadHunter/1.0; +https://streetwise-contact-finder.lovable.app)';
const cache = new Map<string, { expires: number; value: string[] }>();

async function pageEmails(url: string): Promise<string[]> {
  const hit = cache.get(url); if (hit && hit.expires > Date.now()) return hit.value;
  let value: string[] = [];
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'it-IT' }, signal: AbortSignal.timeout(12000) });
    if (res.ok) value = extractPublishedEmails((await res.text()).slice(0, 600000));
  } catch { /* unreachable page: no email */ }
  if (cache.size >= 500) { const k = cache.keys().next().value; if (k) cache.delete(k); }
  cache.set(url, { value, expires: Date.now() + 86400000 });
  return value;
}

const social = (u: string | undefined, host: RegExp) => {
  if (!u) return undefined;
  try { const url = new URL(u.startsWith('http') ? u : `https://${u}`); return host.test(url.hostname) ? url.toString() : undefined; } catch { return undefined; }
};

export async function findFreeEmails(d: { osmId?: string | undefined; listingUrl?: string | undefined; facebook?: string | undefined; instagram?: string | undefined }) {
  const found: FoundEmail[] = [];
  if (d.osmId) {
    try { const { getOsmEmails } = await import('./osm.server');
      for (const e of await getOsmEmails(d.osmId)) found.push({ email: e, source: `https://www.openstreetmap.org/${d.osmId.split(':').slice(1).join('/')}` });
    } catch { /* Overpass busy */ }
  }
  if (d.listingUrl && /^https:\/\/www\.paginegialle\.it\/[a-z0-9-]+$/i.test(d.listingUrl)) {
    for (const e of await pageEmails(d.listingUrl)) found.push({ email: e, source: d.listingUrl });
  }
  const fb = social(d.facebook, /(^|\.)facebook\.com$/i);
  if (fb) for (const e of await pageEmails(fb)) found.push({ email: e, source: fb });
  let ig = social(d.instagram, /(^|\.)instagram\.com$/i);
  if (!ig && d.instagram && /^@?[a-z0-9._]{2,30}$/i.test(d.instagram)) ig = `https://www.instagram.com/${d.instagram.replace(/^@/, '')}/`;
  if (ig) for (const e of await pageEmails(ig)) found.push({ email: e, source: ig });
  return { found };
}
