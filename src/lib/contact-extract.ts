// Pure helpers that pull public business contacts (emails, phones, social
// pages) out of scraped web page text and links. Kept network-free so the
// extraction rules are unit-testable.

export interface ContactInfo {
  emails: string[];
  phones: string[];
  // Phones found right next to the owner's name — likely the owner's own number.
  ownerPhones: string[];
  facebook?: string | undefined;
  instagram?: string | undefined;
  linkedin?: string | undefined;
  owner?: string | undefined;
  website?: string | undefined;
}

export const EMPTY_CONTACTS: ContactInfo = { emails: [], phones: [], ownerPhones: [] };

// Italian mobiles start with 3 — the only numbers that can be on WhatsApp.
export const isMobile = (phone: string) => /^3\d{8,9}$/.test(normalizePhone(phone).replace(/^\+39/, ''));

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}/g;
// Italian landlines (0X...) and mobiles (3XX...), optionally with +39 prefix.
const PHONE_RE = /(?<!\d)(?:\+39[\s./-]?)?(?:0\d{1,3}[\s./-]?\d{5,8}|3\d{2}[\s./-]?\d{3}[\s./-]?\d{3,4})(?!\d)/g;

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
      return u.protocol === 'https:' && u.hostname.replace(/^(www|m)\./, "") === host && u.pathname !== '/' && !/(sharer|share|plugins|dialog|intent|\/tr\?|\/p\/|\/reel\/)/.test(u.pathname + u.search);
    } catch {
      return false;
    }
  });
}

export function extractContacts(text: string, links: string[]): ContactInfo {
  text = [text, ...links.filter((l) => /^(mailto:|tel:)/i.test(l))].join('\n');
  links = [...links, ...(text.match(/https:\/\/[^\s<>"\])]+/g) ?? [])];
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
         .map((phone) => normalizePhone(phone).replace(/^\+39/, ''))
        .filter(isPlausiblePhone),
    ),
  ].slice(0, 5);
  return {
    emails,
    phones,
    facebook: pickSocial(links, "facebook.com") ?? pickSocial(links, "fb.com"),
    instagram: pickSocial(links, "instagram.com"),
    linkedin: links.find((l) => /^https:\/\/([a-z]{2,3}\.)?(www\.)?linkedin\.com\/(in|company)\/[^\/?#]+/i.test(l)),
    owner: text.match(/\b(?:titolare|proprietario|fondatore|owner|chef)\s*[:\-–]?\s*([A-Z][a-zà-ù]+\s+[A-Z][a-zà-ù]+)/)?.[1],
  };
}

export function mergeContacts(...infos: (ContactInfo | null | undefined)[]): ContactInfo {
  const out: ContactInfo = { emails: [], phones: [] };
  for (const info of infos) {
    if (!info) continue;
    out.emails.push(...info.emails.map((e) => e.toLowerCase()));
    out.phones.push(...info.phones.map((p) => normalizePhone(p).replace(/^\+39/, '')));
    out.facebook ??= info.facebook;
    out.instagram ??= info.instagram;
    out.linkedin ??= info.linkedin;
    out.owner ??= info.owner;
    out.website ??= info.website;
  }
  out.emails = [...new Set(out.emails)].slice(0, 5);
  out.phones = [...new Set(out.phones)].slice(0, 5);
  return out;
}

export interface WebResult { url: string; title: string; description: string }

export function normalizeWebResults(value: unknown): WebResult[] {
  if (!value || typeof value !== 'object') return [];
  const data = 'data' in value ? value.data : value;
  const web = data && typeof data === 'object' && 'web' in data ? data.web : data;
  if (!Array.isArray(web)) return [];
  return web.flatMap((item) => {
    if (!item || typeof item.url !== 'string') return [];
    try {
      const url = new URL(item.url);
      if (url.protocol !== 'https:') return [];
      return [{ url: url.href, title: typeof item.title === 'string' ? item.title : '', description: typeof item.description === 'string' ? item.description : '' }];
    } catch { return []; }
  });
}
