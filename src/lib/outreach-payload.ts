import type { Lead } from './leads-data';
import { emailDraft, htmlFromText } from './email-message';
import { isPreviewToken } from './short-link';
import { vercelSiteUrl } from './vercel';

/** Outgoing messages use only revocable, saved preview capabilities. */
export function outreachPayload(lead: Lead, _origin: string, link?: string) {
  if (!link) throw new Error('Link anteprima non ancora disponibile.');
  const url = new URL(link);
  const savedSite = vercelSiteUrl(lead.vercel?.published_url);
  const isSavedSite = !!savedSite && vercelSiteUrl(url.href) === savedSite;
  if (!isSavedSite && (!url.pathname.startsWith('/p/') || !isPreviewToken(url.pathname.slice(3)))) throw new Error('Usa il nuovo link breve o il sito Vercel salvato nel CRM.');
  const draft = emailDraft(lead, url.href);
  return { ...draft, previewUrl: url.href, html: htmlFromText(draft.text, url.href, lead.name) };
}