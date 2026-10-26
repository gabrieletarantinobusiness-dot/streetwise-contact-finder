import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { extractContacts, extractOwnerPhones, mergeContacts, normalizeWebResults } from './contact-extract';
import { firecrawlFetch } from './firecrawl-fetch';

const enrichSchema = z.object({
  name: z.string().trim().min(2).max(200),
  city: z.string().trim().min(1).max(100),
  category: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
});

// Aggregators and platforms that block scrapers or carry no direct contacts.
const SKIP_HOSTS = /(^|\.)(google\.|youtube\.com|tripadvisor\.|thefork\.|booking\.|trustpilot\.|facebook\.com|instagram\.com|fb\.com)/;

// Searches the public web for a business's contact details (phones, emails,
// social pages) and scrapes the most promising pages to extract them.
export const enrichLeadContacts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => enrichSchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env['LOVABLE_API_KEY'];
    const fcKey = process.env['FIRECRAWL_API_KEY'];
    if (!apiKey || !fcKey) throw new Error('Ricerca contatti non configurata.');
    const gw = 'https://connector-gateway.lovable.dev/firecrawl/v2';
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': fcKey };

    const query = `"${data.name.replace(/"/g, '')}" ${data.city} ${data.address ?? ''} telefono email contatti social`;
    const searchRes = await firecrawlFetch(`${gw}/search`, {
      method: 'POST', headers,
      body: JSON.stringify({ query, limit: 8, lang: 'it', country: 'IT' }),
    });
    if (!searchRes.ok) {
      console.error(`Firecrawl search [${searchRes.status}]: ${await searchRes.text()}`);
      throw new Error(`${searchRes.status === 429 ? 'Troppe ricerche in corso: attendi qualche secondo e riprova.' : `Ricerca contatti non disponibile (${searchRes.status}). Riprova più tardi.`}`);
    }
    const ownerRes = await firecrawlFetch(`${gw}/search`, {
      method: "POST", headers,
      body: JSON.stringify({ query: `"${data.name.replace(/"/g, "")}" ${data.city} titolare OR proprietario OR fondatore linkedin`, limit: 5, lang: "it", country: "IT" }),
    }).catch(() => null);
    const ownerResults = ownerRes?.ok ? normalizeWebResults(await ownerRes.json().catch(() => null)) : [];
    const search = await searchRes.json();
    if (search.success === false) { console.error('Firecrawl search:', search); throw new Error('Ricerca contatti non riuscita.'); }
    const results = [...normalizeWebResults(search), ...ownerResults].filter((r, i, a) => a.findIndex((x) => x.url === r.url) === i);
    const urls = results.map((r) => r.url);

    // Social pages often appear directly among the search result URLs.
    const fromSearch = extractContacts(
      results.map((r) => `${r.title ?? ''} ${r.description ?? ''}`).join('\n'),
      urls,
    );

    // Scrape up to 3 content pages (directories, the business's own site, etc.).
    const pages = urls
      .filter((u) => {
        try {
          return !SKIP_HOSTS.test(new URL(u).hostname);
        } catch {
          return false;
        }
      })
      .slice(0, 3);
    let failedPages = 0;
    const scraped = await Promise.all(
      pages.map(async (url) => {
        try {
          const res = await firecrawlFetch(`${gw}/scrape`, {
            method: 'POST', headers,
            body: JSON.stringify({ url, formats: ['markdown', 'links'], onlyMainContent: false }),
          });
          if (!res.ok) { console.error(`Firecrawl scrape [${res.status}]: ${await res.text()}`); failedPages++; return null; }
          const doc = await res.json();
          if (doc.success === false) { console.error('Firecrawl scrape:', doc); failedPages++; return null; }
          const body = doc.data ?? doc;
          const markdown = typeof body.markdown === 'string' ? body.markdown : '';
          const links = Array.isArray(body.links) ? body.links.filter((l: unknown): l is string => typeof l === 'string') : [];
          return extractContacts(markdown, links);
        } catch {
          failedPages++;
          return null;
        }
      }),
    );

    const contacts = mergeContacts(fromSearch, ...scraped);
    // Once the owner is known, look specifically for their personal number.
    if (contacts.owner) {
      const res = await firecrawlFetch(`${gw}/search`, {
        method: 'POST', headers,
        body: JSON.stringify({ query: `"${contacts.owner.replace(/"/g, '')}" "${data.name.replace(/"/g, '')}" telefono OR cellulare`, limit: 5, lang: 'it', country: 'IT' }),
      }).catch(() => null);
      const found = res?.ok ? normalizeWebResults(await res.json().catch(() => null)) : [];
      const text = found.map((r) => `${r.title ?? ''} ${r.description ?? ''}`).join('\n');
      const merged = mergeContacts(contacts, { emails: [], phones: [], ownerPhones: extractOwnerPhones(text, contacts.owner) });
      contacts.ownerPhones = merged.ownerPhones;
    }
    return { ...contacts, sources: urls, partial: failedPages > 0, checkedAt: new Date().toISOString() };
  });
