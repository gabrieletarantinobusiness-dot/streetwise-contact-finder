// Pure helpers for the free "find emails for all" CRM action: only addresses
// literally published on a page are kept; nothing is guessed or composed.
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const JUNK = /(example\.|sentry|wixpress|paginegialle|italiaonline|facebook\.com|fbcdn|instagram\.com|cdninstagram|@2x|\.(png|jpe?g|gif|webp|svg|css|js)$|^(no-?reply|privacy|dpo|abuse)@)/i;

export function isRealEmail(e: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e) && !JUNK.test(e) && e.length <= 80;
}

export function extractPublishedEmails(html: string): string[] {
  const decoded = html.replace(/&#64;|&commat;|\\u0040/gi, '@').replace(/%40/g, '@');
  const found = [...decoded.matchAll(EMAIL_RE)].map(m => m[0].toLowerCase().replace(/^u003e/, ''));
  return [...new Set(found)].filter(isRealEmail);
}

export interface FoundEmail { email: string; source: string }

/** Merge new finds into a lead's emails, keeping the first source seen for each address. */
export function mergeFound(existing: string[] | undefined, sources: Record<string, string> | undefined, found: FoundEmail[]) {
  const emails = [...(existing ?? [])];
  const emailSources = { ...(sources ?? {}) };
  for (const f of found) {
    const e = f.email.toLowerCase();
    if (!isRealEmail(e)) continue;
    if (!emails.some(x => x.toLowerCase() === e)) emails.push(e);
    emailSources[e] ??= f.source;
  }
  return { emails, emailSources };
}
