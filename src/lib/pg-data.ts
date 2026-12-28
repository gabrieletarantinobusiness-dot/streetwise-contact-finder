// Pure parser for PagineGialle search-result pages (free public directory).
// Network-free so the extraction rules stay unit-testable.
import type { Category, Lead } from './leads-data';
import { isPlausiblePhone, normalizePhone } from './contact-extract';

export const PG_TERMS: Record<Category, string> = {
  'Ristoranti & Pizzerie': 'pizzerie', Bar: 'bar', Idraulici: 'idraulici',
  'Meccanici & Carrozzerie': 'autofficine', 'Parrucchieri & Barbieri': 'parrucchieri',
  'Centri Estetici': 'estetiste', Dentisti: 'dentisti', Nutrizionisti: 'nutrizionisti', Palestre: 'palestre',
};

const decode = (s: string) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (s: string) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const phoneOf = (raw: string) => { const p = normalizePhone(raw).replace(/^\+39/, ''); return isPlausiblePhone(p) ? p : undefined; };

export interface PgListing { slug: string; url: string; name: string; address: string; phones: string[]; whatsapp?: string; website?: string; hasWebsite?: boolean }

/** Recognizes website buttons irrespective of attribute order, including detail pages. */
export function parsePgWebsite(html: string): { hasWebsite: boolean; website?: string } {
  let hasWebsite = false;
  for (const match of html.matchAll(/<(?:a|button)\b([^>]*)>([\s\S]*?)<\/(?:a|button)>/gi)) {
    const attrs = decode(match[1] ?? '');
    if (!/clic_(?:listato|scheda)_www/i.test(attrs) &&
        !/\b(?:title|aria-label)=["'][^"']*sito\s+web/i.test(attrs) &&
        !/^sito\s+web$/i.test(text(match[2] ?? ''))) continue;
    hasWebsite = true;
    const href = /\bhref=["']([^"']+)["']/i.exec(attrs)?.[1];
    if (href && /^https?:\/\//i.test(href)) {
      try { const url = new URL(href);
        if (!/(^|\.)paginegialle\.it$/i.test(url.hostname)) return { hasWebsite, website: href };
      } catch { /* The button alone still proves a website is listed. */ }
    }
  }
  return { hasWebsite };
}

export function parsePgListings(html: string): PgListing[] {
  const out: PgListing[] = [];
  for (const raw of html.split(/class="search-itm\s/).slice(1)) {
    const item = raw.replace(/<svg[\s\S]*?<\/svg>/g, '');
    const url = /href="(https:\/\/www\.paginegialle\.it\/[a-z0-9-]+)"/i.exec(item)?.[1];
    const name = /<h2[^>]*search-itm__rag[^>]*>([\s\S]*?)<\/h2>/.exec(item)?.[1];
    if (!url || !name) continue;
    const address = text(/class="search-itm__adr"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/.exec(item)?.[1] ?? '');
    const phones = [...new Set([...item.matchAll(/search-itm__phone-item">([^<]+)</g)].map(m => phoneOf(m[1] ?? '')).filter((p): p is string => !!p))];
    const wa = /href="https:\/\/wa\.me\/(\+?\d+)/.exec(item)?.[1];
    const site = parsePgWebsite(item);
    const whatsapp = wa ? phoneOf(wa) : undefined;
    out.push({ slug: url.split('/').pop()!, url, name: text(name), address, phones,
      ...(whatsapp ? { whatsapp } : {}), ...(site.hasWebsite ? { hasWebsite: true } : {}), ...(site.website ? { website: site.website } : {}) });
  }
  return out;
}

export function pgToLead(p: PgListing, category: Category, city: string, center: { lat: number; lng: number }): Lead {
  const phones = [...new Set([...p.phones, ...(p.whatsapp ? [p.whatsapp] : [])])];
  return { id: `pg:${p.slug}`, source: 'pg', listingUrl: p.url, name: p.name, category, city,
    address: p.address, lat: center.lat, lng: center.lng, rating: 0, reviews: 0,
    ...(phones[0] ? { phone: phones[0] } : {}), ...(phones.length > 1 ? { extraPhones: phones.slice(1) } : {}),
    ...(p.whatsapp ? { whatsapp: p.whatsapp } : {}),
    ...(p.website ? { website: p.website } : {}), ...(p.hasWebsite || p.website ? { websiteCheck: 'found' as const } : {}) };
}
