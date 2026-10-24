// Pure helpers that pull public business contacts (emails, phones, social
// pages) out of scraped web page text and links. Kept network-free so the
// extraction rules are unit-testable.

export interface ContactInfo {
  emails: string[];
  phones: string[];
  facebook?: string | undefined;
  instagram?: string | undefined;
  website?: string | undefined;
}

export const EMPTY_CONTACTS: ContactInfo = { emails: [], phones: [] };

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}/g;
// Italian landlines (0X...) and mobiles (3XX...), optionally with +39 prefix.
const PHONE_RE = /(?:\+39[\s./-]?)?(?:0\d{1,3}[\s./-]?\d{5,8}|3\d{2}[\s./-]?\d{3}[\s./-]?\d{3,4})/g;

const EMAIL_BLOCKLIST = /(example\.|sentry|wixpress|@2x\.|@3x\.|\.png$|\.jpg$|\.jpeg$|\.gif$|\.webp$|\.svg$|u003e|noreply|no-reply)/i;

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  return digits.replace(/(?!^)\+/g, "");
}

export function isPlausiblePhone(raw: string): boolean {
  const digits = normalizePhone(raw).replace(/^\+39/, "");
  return /^0\d{6,10}$/.test(digits) || /^3\d{8,9}$/.test(digits);
}

function pickSocial(links: string[], host: string): string | undefined {
  return links.find((l) => {
    try {
      const u = new URL(l);
      return u.hostname.replace(/^www\./, "") === host && !/(sharer|share|plugins|dialog|intent|\/tr\?)/.test(u.pathname + u.search);
    } catch {
      return false;
    }
  });
}

export function extractContacts(text: string, links: string[]): ContactInfo {
  const emails = [
    ...new Set(
      (text.match(EMAIL_RE) ?? [])
        .map((e) => e.toLowerCase())
        .filter((e) => !EMAIL_BLOCKLIST.test(e)),
    ),
  ].slice(0, 5);
  const phones = [
    ...new Set(
      (text.match(PHONE_RE) ?? [])
        .map(normalizePhone)
        .filter(isPlausiblePhone),
    ),
  ].slice(0, 5);
  return {
    emails,
    phones,
    facebook: pickSocial(links, "facebook.com") ?? pickSocial(links, "fb.com"),
    instagram: pickSocial(links, "instagram.com"),
  };
}

export function mergeContacts(...infos: (ContactInfo | null | undefined)[]): ContactInfo {
  const out: ContactInfo = { emails: [], phones: [] };
  for (const info of infos) {
    if (!info) continue;
    out.emails.push(...info.emails);
    out.phones.push(...info.phones);
    out.facebook ??= info.facebook;
    out.instagram ??= info.instagram;
    out.website ??= info.website;
  }
  out.emails = [...new Set(out.emails)].slice(0, 5);
  out.phones = [...new Set(out.phones)].slice(0, 5);
  return out;
}
