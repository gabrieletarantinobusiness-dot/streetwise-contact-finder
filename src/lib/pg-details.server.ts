import { parsePgWebsite, PG_LISTING_URL } from './pg-data';
import { extractPublishedEmails } from './free-emails';

export interface PgDetails {
  status: 'found' | 'none' | 'unknown';
  website?: string;
  emails: string[];
}

/** Checks visible copy only: ordinary PagineGialle pages embed `recaptcha_sitekey`
 *  in inline scripts, which is not a bot challenge. */
function isChallengePage(html: string): boolean {
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return /captcha|verify you are human|access denied|just a moment|attention required|cloudflare ray id/i.test(visible);
}

/** Free bounded read: an error or challenge never proves absence of a website. */
export async function readPgDetails(url: string, fetcher: typeof fetch = fetch): Promise<PgDetails> {
  const unknown: PgDetails = { status: 'unknown', emails: [] };
  if (!PG_LISTING_URL.test(url)) return unknown;
  try {
    const res = await fetcher(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LeadHunter/1.0)', 'Accept-Language': 'it-IT' },
      signal: AbortSignal.timeout(12000), redirect: 'manual',
    });
    if (!res.ok) return unknown;
    const html = await res.text();
    if (html.length > 2_000_000 || !/<h1\b/i.test(html) || isChallengePage(html)) return unknown;
    const site = parsePgWebsite(html);
    return { status: site.hasWebsite ? 'found' : 'none',
      ...(site.website ? { website: site.website } : {}), emails: extractPublishedEmails(html) };
  } catch { return unknown; }
}