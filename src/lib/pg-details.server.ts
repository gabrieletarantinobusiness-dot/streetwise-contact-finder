import { parsePgWebsite } from './pg-data';
import { extractPublishedEmails } from './free-emails';

export interface PgDetails {
  status: 'found' | 'none' | 'unknown';
  website?: string;
  emails: string[];
}

/** Free bounded read: an error or challenge never proves absence of a website. */
export async function readPgDetails(url: string, fetcher: typeof fetch = fetch): Promise<PgDetails> {
  const unknown: PgDetails = { status: 'unknown', emails: [] };
  if (!/^https:\/\/www\.paginegialle\.it\/[a-z0-9-]+$/i.test(url)) return unknown;
  try {
    const res = await fetcher(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LeadHunter/1.0)', 'Accept-Language': 'it-IT' },
      signal: AbortSignal.timeout(12000), redirect: 'manual',
    });
    if (!res.ok) return unknown;
    const html = await res.text();
    if (html.length > 2_000_000 || !/<h1\b/i.test(html) ||
        /captcha|verify you are human|access denied|just a moment/i.test(html)) return unknown;
    const site = parsePgWebsite(html);
    return { status: site.hasWebsite ? 'found' : 'none',
      ...(site.website ? { website: site.website } : {}), emails: extractPublishedEmails(html) };
  } catch { return unknown; }
}