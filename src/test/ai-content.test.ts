import { describe, expect, it } from 'vitest';
import { aiContentSchema, reviewedAiContentSchema } from '@/lib/ai-content';
import { decodePreview, encodePreview, previewFromLead } from '@/lib/site-preview';
import type { Lead } from '@/lib/leads-data';

const ai = { tagline: 'Pizza a Palermo', story: 'Storia', services: ['a', 'b', 'c'], menuTitle: 'Menu',
  menu: [{ title: 'Pizze', items: [{ name: 'Norma', desc: 'Melanzane', price: '10 €' }] }, { title: 'Dolci', items: [{ name: 'Cannolo', desc: 'Ricotta', price: '4 €' }] }],
  timeline: [{ title: 'x', text: 'y' }, { title: 'x', text: 'y' }, { title: 'x', text: 'y' }],
  faq: [{ q: 'q', a: 'a' }, { q: 'q', a: 'a' }, { q: 'q', a: 'a' }] };

describe('Tailored preview content', () => {
  it('accepts well-formed content and rejects missing sections', () => {
    expect(aiContentSchema.safeParse(ai).success).toBe(true);
    expect(aiContentSchema.safeParse({ ...ai, menu: [] }).success).toBe(false);
  });
  it('validates both the corrected copy and a bounded review summary', () => {
    expect(reviewedAiContentSchema.safeParse({ content: ai, summary: 'Testi controllati e corretti.' }).success).toBe(true);
    expect(reviewedAiContentSchema.safeParse({ content: { ...ai, faq: [] }, summary: 'Controllato.' }).success).toBe(false);
    expect(reviewedAiContentSchema.safeParse({ content: ai, summary: '' }).success).toBe(false);
  });
  it('travels with the lead into the preview link', () => {
    const lead = { id: 'pg:x', name: 'Nonna Marì', category: 'Ristoranti & Pizzerie', address: '', city: 'Palermo', lat: 0, lng: 0, rating: 0, reviews: 0, aiContent: ai } as Lead;
    expect(decodePreview(encodePreview(previewFromLead(lead)))?.ai?.menu[0]?.items[0]?.name).toBe('Norma');
  });
});

describe('Broken AI texts', () => {
  it('are dropped from the preview link instead of crashing the page', () => {
    const bad = encodePreview({ n: 'X', c: 'Bar', a: '', t: 'Roma', r: 0, v: 0, lat: 0, lng: 0, ai: { tagline: 'x' } as never });
    expect(decodePreview(bad)?.ai).toBeUndefined();
  });
});
