import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { extractContacts, mergeContacts } from './contact-extract';

const enrichSchema = z.object({
  name: z.string().trim().min(2).max(200),
  city: z.string().trim().min(1).max(100),
  category: z.string().trim().max(100).optional(),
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

    const query = `${data.name} ${data.city} telefono email contatti`;
    const searchRes = await fetch(`${gw}/search`, {
      method: 'POST', headers,
      body: JSON.stringify({ query, limit: 8, lang: 'it', country: 'IT' }),
    });
    if (!searchRes.ok) throw new Error(`Ricerca web [${searchRes.status}]: ${await searchRes.text()}`);
    const search = await searchRes.json();
    const results = (search.data ?? []) as { url?: string; title?: string; description?: string }[];
    const urls = results.map((r) => r.url).filter((u): u is string => !!u);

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
    const scraped = await Promise.all(
      pages.map(async (url) => {
        try {
          const res = await fetch(`${gw}/scrape`, {
            method: 'POST', headers,
            body: JSON.stringify({ url, formats: ['markdown', 'links'], onlyMainContent: true }),
          });
          if (!res.ok) return null;
          const doc = await res.json();
          const markdown = (doc.markdown ?? doc.data?.markdown ?? '') as string;
          const links = (doc.links ?? doc.data?.links ?? []) as string[];
          return extractContacts(markdown, links);
        } catch {
          return null;
        }
      }),
    );

    const contacts = mergeContacts(fromSearch, ...scraped);
    return { ...contacts, sources: pages };
  });
