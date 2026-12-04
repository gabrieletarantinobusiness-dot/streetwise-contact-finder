import { extractPublishedEmails, isRealEmail, type FoundEmail } from './free-emails';

export type ProviderStatus = 'ok' | 'empty' | 'exhausted' | 'error';
export interface ProviderAttempt { provider: string; status: ProviderStatus }
export interface SearchResult { url: string; title: string; content: string }
export interface EmailDiscoveryResult {
  found: FoundEmail[];
  attempts: ProviderAttempt[];
  retryable: boolean;
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Accept only results that actually mention the full business name. */
export function isLeadResult(result: SearchResult, name: string): boolean {
  const business = normalize(name);
  const haystack = normalize(`${result.title} ${result.content} ${result.url.replace(/[-_/]/g, ' ')}`);
  return business.length >= 4 && haystack.includes(business);
}

/** Search providers can return arbitrary URLs: fetch only public HTTPS pages. */
export function publicHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const privateHost = host === 'localhost' || host.endsWith('.local') || host === '::1' || host === '[::1]' ||
      /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^\[?(fc|fd|fe80)/.test(host);
    if (url.protocol !== 'https:' || url.username || url.password || privateHost) return undefined;
    return url.href;
  } catch { return undefined; }
}

function parseResults(value: unknown, name: string, firecrawl = false): SearchResult[] {
  if (!value || typeof value !== 'object') return [];
  const container = firecrawl && 'data' in value ? value.data : value;
  const list = container && typeof container === 'object' && 'results' in container ? container.results :
    container && typeof container === 'object' && 'web' in container ? container.web : [];
  if (!Array.isArray(list)) return [];
  return list.flatMap((item): SearchResult[] => {
    if (!item || typeof item !== 'object') return [];
    const url = publicHttpsUrl('url' in item ? item.url : undefined);
    if (!url) return [];
    const title = 'title' in item && typeof item.title === 'string' ? item.title : '';
    const content = ['content', 'description', 'markdown'].flatMap((key) => {
      const field = key in item ? item[key as keyof typeof item] : undefined;
      return typeof field === 'string' ? [field] : [];
    }).join('\n').slice(0, 600000);
    return [{ url, title, content }];
  }).filter((r) => isLeadResult(r, name)).slice(0, 5);
}

export const parseTavilyResults = (value: unknown, name: string) => parseResults(value, name);
export const parseFirecrawlResults = (value: unknown, name: string) => parseResults(value, name, true);

/** Emails must be literally present in a result snippet or published page. */
export function emailsInResults(results: SearchResult[]): FoundEmail[] {
  const byEmail = new Map<string, FoundEmail>();
  for (const result of results) {
    for (const email of extractPublishedEmails(`${result.title}\n${result.content}`)) {
      if (isRealEmail(email) && !byEmail.has(email)) byEmail.set(email, { email, source: result.url });
    }
  }
  return [...byEmail.values()];
}
