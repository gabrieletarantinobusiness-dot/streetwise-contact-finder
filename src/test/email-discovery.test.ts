import { describe, expect, it, vi } from 'vitest';
import { emailsInResults, isLeadResult, parseTavilyResults, publicHttpsUrl } from '@/lib/email-discovery';
import { discoverWebEmails } from '@/lib/free-emails.server';

describe('no-card email discovery', () => {
  it('keeps only results naming the business and emails literally present', () => {
    const results = parseTavilyResults({ results: [
        { url: 'https://pizzeriabella.it/contatti', title: 'Pizzeria Bella Palermo', content: 'Scrivici: info@pizzeriabella.it' },
        { url: 'https://altra.it', title: 'Pizzeria diversa', content: 'wrong@altra.it' },
        { url: 'https://pizzeriabella.it/none', title: 'Pizzeria Bella Palermo', content: 'Telefono 091 123456' },
      ] }, 'Pizzeria Bella');
    expect(results).toHaveLength(2);
    expect(emailsInResults(results)).toEqual([{ email: 'info@pizzeriabella.it', source: 'https://pizzeriabella.it/contatti' }]);
  });

  it('rejects irrelevant results and non-public page addresses', () => {
    expect(isLeadResult({ url: 'https://x.it', title: 'Altra attività', content: '' }, 'Pizzeria Bella')).toBe(false);
    expect(publicHttpsUrl('http://pizzeriabella.it')).toBeUndefined();
    expect(publicHttpsUrl('https://127.0.0.1/admin')).toBeUndefined();
    expect(publicHttpsUrl('https://pizzeriabella.it/contatti')).toBe('https://pizzeriabella.it/contatti');
  });

  it('falls back from exhausted Tavily keyless and personal key to personal Firecrawl', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('quota', { status: 429 }))
      .mockResolvedValueOnce(new Response('quota', { status: 402 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { web: [{ url: 'https://pizzeriabella.it', title: 'Pizzeria Bella Palermo', description: 'Email info@pizzeriabella.it' }] } }), { status: 200 }));
    const result = await discoverWebEmails(
      { name: 'Pizzeria Bella', city: 'Palermo', category: 'Ristoranti & Pizzerie' },
      { tavilyKey: 'test-tavily', firecrawlOwnKey: 'test-own-firecrawl', lovableKey: 'test-gateway' },
      fetcher,
    );
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(result.found).toEqual([{ email: 'info@pizzeriabella.it', source: 'https://pizzeriabella.it/' }]);
    expect(result.attempts.map(a => a.status)).toEqual(['exhausted', 'exhausted', 'ok']);
    expect(result.retryable).toBe(false);
  });

  it('returns no email and marks the scan retryable when every provider is exhausted', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('quota', { status: 429 }))
      .mockResolvedValueOnce(new Response('quota', { status: 402 }))
      .mockResolvedValueOnce(new Response('quota', { status: 429 }));
    const result = await discoverWebEmails(
      { name: 'Pizzeria Bella', city: 'Palermo' },
      { tavilyKey: 'test-tavily', firecrawlOwnKey: 'test-own-firecrawl', lovableKey: 'test-gateway' },
      fetcher,
    );
    expect(result.found).toEqual([]);
    expect(result.retryable).toBe(true);
  });
});
