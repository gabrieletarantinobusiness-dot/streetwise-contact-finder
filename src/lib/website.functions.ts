import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { normalizeWebResults } from './contact-extract';
import { pickOwnWebsite } from './website-check';
import { firecrawlFetch } from './firecrawl-fetch';

// Searches the web to confirm whether a business without a website on Google
// Maps actually has its own site somewhere else.
export const verifyWebsite = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ name: z.string().trim().min(2).max(200), city: z.string().trim().min(1).max(100) }).parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env['LOVABLE_API_KEY'];
    const fcKey = process.env['FIRECRAWL_API_KEY'];
    if (!apiKey || !fcKey) throw new Error('Verifica sito non configurata.');
    const res = await firecrawlFetch('https://connector-gateway.lovable.dev/firecrawl/v2/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': fcKey },
      body: JSON.stringify({ query: `"${data.name.replace(/"/g, '')}" ${data.city} sito ufficiale`, limit: 8, lang: 'it', country: 'IT' }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Firecrawl search [${res.status}]: ${body}`);
      throw new Error(`Verifica sito non disponibile (${res.status}).`);
    }
    const website = pickOwnWebsite(data.name, normalizeWebResults(await res.json()));
    return { website: website ?? null };
  });
