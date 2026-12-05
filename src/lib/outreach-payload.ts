import type { Lead } from './leads-data';
import { emailDraft, htmlFromText } from './email-message';
import { encodePreview, previewFromLead } from './site-preview';

/** One personalized message and a self-contained preview for the selected business. */
export function outreachPayload(lead: Lead, origin: string, link?: string) {
  const url = link ? new URL(link) : new URL('/anteprima', origin);
  if (!link) url.searchParams.set('d', encodePreview(previewFromLead(lead)));
  const draft = emailDraft(lead, url.href);
  return { ...draft, previewUrl: url.href, html: htmlFromText(draft.text, url.href, lead.name) };
}