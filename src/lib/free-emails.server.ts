import { extractPublishedEmails, type FoundEmail } from './free-emails';
import {
  emailsInResults, parseFirecrawlResults, parseTavilyResults, publicHttpsUrl,
  type EmailDiscoveryResult, type ProviderAttempt, type ProviderStatus, type SearchResult,
} from './email-discovery';

const UA = 'Mozilla/5.0 (compatible; LeadHunter/1.0; +https://streetwise-contact-finder.lovable.app)';
const cache = new Map<string, { expires: number; value: string[]; ok: boolean }>();

type Fetcher = typeof fetch;
interface DiscoveryKeys { tavilyKey?: string | undefined; firecrawlOwnKey?: string | undefined; lovableKey?: string | undefined }
interface ProviderResponse { response: Response; body: unknown }

async function directPage(url: string, fetcher: Fetcher = fetch): Promise<{ emails: string[]; ok: boolean }> {
  const hit = cache.get(url); if (hit && hit.expires > Date.now()) return { emails: hit.value, ok: hit.ok };
  let value: string[] = [];
  let ok = false;
  try {
    const safe = publicHttpsUrl(url);
    if (!safe) return { emails: [], ok: false };
    const res = await fetcher(safe, { headers: { 'User-Agent': UA, 'Accept-Language': 'it-IT' }, signal: AbortSignal.timeout(12000), redirect: 'manual' });
    if (res.ok) {
      value = extractPublishedEmails((await res.text()).slice(0, 600000));
      ok = true;
    }
  } catch { /* unreachable page: another reader will try */ }
  if (cache.size >= 500) { const k = cache.keys().next().value; if (k) cache.delete(k); }
  cache.set(url, { value, ok, expires: Date.now() + 86400000 });
  return { emails: value, ok };
}

async function pageEmails(url: string): Promise<string[]> { return (await directPage(url)).emails; }

const social = (u: string | undefined, host: RegExp) => {
  if (!u) return undefined;
  try { const url = new URL(u.startsWith('http') ? u : `https://${u}`); return host.test(url.hostname) ? url.toString() : undefined; } catch { return undefined; }
};

function statusFor(status: number): ProviderStatus { return status === 402 || status === 429 ? 'exhausted' : 'error'; }

async function providerCall(
  provider: string,
  attempts: ProviderAttempt[],
  fetcher: Fetcher,
  url: string,
  init: RequestInit,
): Promise<ProviderResponse | null> {
  try {
    const response = await fetcher(url, { ...init, signal: AbortSignal.timeout(25000), redirect: 'manual' });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      attempts.push({ provider, status: statusFor(response.status) });
      return null;
    }
    const body: unknown = await response.json();
    attempts.push({ provider, status: 'ok' });
    return { response, body };
  } catch {
    attempts.push({ provider, status: 'error' });
    return null;
  }
}

async function tavilySearch(query: string, name: string, key: string | undefined, attempts: ProviderAttempt[], fetcher: Fetcher) {
  const provider = key ? 'Tavily (chiave personale)' : 'Tavily gratuito';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers['Authorization'] = `Bearer ${key}`;
  else headers['X-Tavily-Access-Mode'] = 'keyless';
  const result = await providerCall(provider, attempts, fetcher, 'https://api.tavily.com/search', {
    method: 'POST', headers,
    body: JSON.stringify({ query, max_results: 5, search_depth: 'basic', country: 'italy', include_answer: false }),
  });
  return result ? parseTavilyResults(result.body, name) : null;
}

function ownFirecrawl(provider: string, attempts: ProviderAttempt[], keys: DiscoveryKeys, fetcher: Fetcher, path: string, body: object) {
  if (!keys.firecrawlOwnKey || !keys.lovableKey) return Promise.resolve(null);
  return providerCall(provider, attempts, fetcher, `https://connector-gateway.lovable.dev/firecrawl/v2${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${keys.lovableKey}`, 'X-Connection-Api-Key': keys.firecrawlOwnKey },
    body: JSON.stringify(body),
  });
}

async function firecrawlSearch(query: string, name: string, keys: DiscoveryKeys, attempts: ProviderAttempt[], fetcher: Fetcher) {
  const result = await ownFirecrawl('Firecrawl personale', attempts, keys, fetcher, '/search', { query, limit: 5, lang: 'it', country: 'IT' });
  return result ? parseFirecrawlResults(result.body, name) : null;
}

async function jinaEmails(url: string, attempts: ProviderAttempt[], fetcher: Fetcher): Promise<{ found: FoundEmail[]; ok: boolean }> {
  try {
    const response = await fetcher(`https://r.jina.ai/${url}`, { headers: { Accept: 'text/plain' }, signal: AbortSignal.timeout(25000), redirect: 'manual' });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      attempts.push({ provider: 'Jina Reader anonimo', status: statusFor(response.status) });
      return { found: [], ok: false };
    }
    const text = (await response.text()).slice(0, 600000);
    attempts.push({ provider: 'Jina Reader anonimo', status: 'ok' });
    return { found: extractPublishedEmails(text).map(email => ({ email, source: url })), ok: true };
  } catch {
    attempts.push({ provider: 'Jina Reader anonimo', status: 'error' });
    return { found: [], ok: false };
  }
}

const unique = (found: FoundEmail[]) => [...new Map(found.map(f => [f.email.toLowerCase(), f])).values()];

/** Search/read fallback chain. Only the explicitly linked personal Firecrawl key is accepted. */
export async function discoverWebEmails(
  d: { name: string; city: string; category?: string | undefined },
  keys: DiscoveryKeys,
  fetcher: Fetcher = fetch,
): Promise<EmailDiscoveryResult> {
  const attempts: ProviderAttempt[] = [];
  const query = `"${d.name.replace(/"/g, '')}" ${d.city} ${d.category ?? ''} email contatti`;
  let results: SearchResult[] = [];
  let searchSucceeded = false;

  for (const search of [
    () => tavilySearch(query, d.name, undefined, attempts, fetcher),
    () => tavilySearch(query, d.name, keys.tavilyKey, attempts, fetcher),
    () => firecrawlSearch(query, d.name, keys, attempts, fetcher),
  ]) {
    const foundResults = await search();
    if (foundResults) searchSucceeded = true;
    if (foundResults?.length) { results = foundResults; break; }
    if (foundResults && !foundResults.length) attempts.push({ provider: 'Risultati pertinenti', status: 'empty' });
  }

  let found = emailsInResults(results);
  let successfulPageReads = 0;
  if (!found.length) {
    for (const result of results.slice(0, 3)) {
      const page = await directPage(result.url, fetcher);
      if (page.ok) successfulPageReads++;
      found.push(...page.emails.map(email => ({ email, source: result.url })));
      if (found.length) break;
    }
  }
  if (!found.length) {
    for (const result of results.slice(0, 2)) {
      const page = await jinaEmails(result.url, attempts, fetcher);
      if (page.ok) successfulPageReads++;
      found.push(...page.found);
      if (found.length) break;
    }
  }
  if (!found.length) {
    for (const result of results.slice(0, 2)) {
      const page = await ownFirecrawl('Firecrawl personale (lettura pagina)', attempts, keys, fetcher, '/scrape', { url: result.url, formats: ['markdown'], onlyMainContent: false });
      if (page) {
        successfulPageReads++;
        const body = page.body && typeof page.body === 'object' && 'data' in page.body ? page.body.data : page.body;
        const markdown = body && typeof body === 'object' && 'markdown' in body && typeof body.markdown === 'string' ? body.markdown : '';
        found.push(...extractPublishedEmails(markdown).map(email => ({ email, source: result.url })));
      }
      if (found.length) break;
    }
  }

  found = unique(found);
  const retryable = !found.length && (!searchSucceeded || (results.length > 0 && successfulPageReads === 0 && attempts.some(a => a.status === 'error' || a.status === 'exhausted')));
  return { found, attempts, retryable };
}

export async function findFreeEmails(
  d: { name: string; city: string; category?: string | undefined; osmId?: string | undefined; listingUrl?: string | undefined; facebook?: string | undefined; instagram?: string | undefined },
  keys: DiscoveryKeys = {},
) {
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
  if (found.length) return { found: unique(found), attempts: [{ provider: 'OSM / directory / social', status: 'ok' as const }], retryable: false };

  const discovered = await discoverWebEmails(d, keys);
  return { ...discovered, attempts: [{ provider: 'OSM / directory / social', status: 'empty' as const }, ...discovered.attempts] };
}
