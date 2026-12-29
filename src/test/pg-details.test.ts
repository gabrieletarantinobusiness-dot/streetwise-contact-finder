import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPgDetails } from '@/lib/pg-details.server';
import { findFreeEmails } from '@/lib/free-emails.server';
import { prepareDrafts } from '@/lib/agent.server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

const url = 'https://www.paginegialle.it/pizza-lab';
const readable = '<h1>Pizza Lab</h1>';
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('individual PagineGialle website check', () => {
  it('finds the website inside the detail page and extracts published email in the same read', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(`${readable}<a href="https://pizza.it" title="Sito web">Apri</a> info@pizza.it`));
    expect(await readPgDetails(url, fetcher)).toEqual({ status: 'found', website: 'https://pizza.it', emails: ['info@pizza.it'] });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('accepts a readable page without a website CTA', async () => {
    expect(await readPgDetails(url, vi.fn<typeof fetch>().mockResolvedValue(new Response(readable)))).toEqual({ status: 'none', emails: [] });
  });
  it('does not call a blocked or empty page proof of no website', async () => {
    for (const response of [new Response('blocked', { status: 429 }), new Response(''), new Response(`${readable}Verify you are human`)]) {
      expect((await readPgDetails(url, vi.fn<typeof fetch>().mockResolvedValue(response))).status).toBe('unknown');
    }
  });
  it('ignores recaptcha_sitekey in inline scripts and checks nested detail URLs', async () => {
    const nested = 'https://www.paginegialle.it/palermo-pa/ristoranti/pizzeria-villa-costanza';
    const html = `<script>recaptcha_sitekey:"6Lc...", captcha:true</script>${readable}<a data-tr="scheda_azienda__cta_sitoweb" href="https://villacostanza.com">Sito web</a>info@villacostanza.com`;
    expect(await readPgDetails(nested, vi.fn<typeof fetch>().mockResolvedValue(new Response(html))))
      .toEqual({ status: 'found', website: 'https://villacostanza.com', emails: ['info@villacostanza.com'] });
  });
  it('never follows an arbitrary URL', async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const bad of ['https://localhost/private', 'https://www.paginegialle.it/ricerca/pizzerie/palermo',
      'https://www.paginegialle.it/pizza-lab/contattaci']) {
      expect((await readPgDetails(bad, fetcher)).status).toBe('unknown');
    }
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('returns website evidence through the normal email-discovery path', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(`${readable}<a href="https://pizza.it">Sito web</a>info@pizza.it`)));
    expect(await findFreeEmails({ name: 'Pizza Lab', city: 'Roma', listingUrl: url })).toMatchObject({
      website: 'https://pizza.it', websiteCheck: 'found', pgWebsiteChecked: true,
      found: [{ email: 'info@pizza.it', source: url }],
    });
  });
});

describe('final server-side draft gate', () => {
  it('blocks known websites, newly discovered websites and unreadable PG pages; allows checked no-site prospects', async () => {
    vi.stubEnv('DISCORD_API_KEY', '');
    const nestedSite = 'https://www.paginegialle.it/palermo-pa/ristoranti/pizzeria-villa-costanza';
    const nestedSocial = 'https://www.paginegialle.it/palermo-pa/bar/pasticceria-alba_3';
    const leads = [
      { id: 'known', website: 'https://known.it' },
      { id: 'hidden', source: 'pg', listingUrl: url },
      { id: 'blocked', source: 'pg', listingUrl: 'https://www.paginegialle.it/blocked' },
      { id: 'nested', source: 'pg', listingUrl: nestedSite },
      { id: 'socialOnly', source: 'pg', listingUrl: nestedSocial },
      { id: 'ready', source: 'pg', pgWebsiteChecked: true, websiteCheck: 'none' },
    ].map(l => ({ name: 'Pizza Lab', category: 'Ristoranti & Pizzerie', emails: ['info@pizza.it'], ...l }));
    const inserts: unknown[] = [], updates: unknown[] = [];
    const admin = { from: (table: string) => {
      let op = 'select';
      const chain: Record<string, unknown> = new Proxy({}, { get: (_target, key: string) => {
        if (key === 'then') return (resolve: (v: unknown) => unknown) => {
          const data = op !== 'select' ? null : table === 'outreach_email_access' ? { user_id: 'u' } :
            table === 'crm_leads' ? leads.map(l => ({ lead_id: l.id, data: l })) :
            table === 'preview_links' ? leads.map(l => ({ lead_id: l.id, access_token: 'a'.repeat(32) })) : [];
          return Promise.resolve({ data, error: null }).then(resolve);
        };
        return (...args: unknown[]) => {
          if (key === 'insert') { op = key; inserts.push(args[0]); }
          if (key === 'update') { op = key; updates.push(args[0]); }
          if (key === 'single') return Promise.resolve({ data: { id: 'draft' }, error: null });
          return chain;
        };
      }});
      return chain;
    }} as unknown as SupabaseClient<Database>;
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async input => {
      const target = String(input);
      if (target.endsWith('/blocked')) return new Response('blocked', { status: 429 });
      if (target.endsWith('/pasticceria-alba_3'))
        return new Response(`${readable}<a title="Sito web - Alba" href="https://www.facebook.com/alba">Sito web</a>`);
      return new Response(`${readable}<a href="https://pizza.it">Sito web</a>`);
    });
    vi.stubGlobal('fetch', fetcher);
    expect((await prepareDrafts(admin, 'u')).created).toBe(2);
    expect(inserts).toEqual([expect.objectContaining({ lead_id: 'socialOnly' }), expect.objectContaining({ lead_id: 'ready' })]);
    expect(updates).toEqual([
      expect.objectContaining({ data: expect.objectContaining({ id: 'hidden', website: 'https://pizza.it', websiteCheck: 'found' }) }),
      expect.objectContaining({ data: expect.objectContaining({ id: 'nested', website: 'https://pizza.it', websiteCheck: 'found' }) }),
      expect.objectContaining({ data: expect.objectContaining({ id: 'socialOnly', websiteCheck: 'none', pgWebsiteChecked: true }) }),
    ]);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
});