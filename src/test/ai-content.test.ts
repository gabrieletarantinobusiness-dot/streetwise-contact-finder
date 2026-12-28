import { describe, expect, it } from 'vitest';
import { AI_CONTENT_JSON_SCHEMA, aiContentSchema, MOBILE_COPY_LIMITS, mobileCopyIssue, reviewedAiContentSchema } from '@/lib/ai-content';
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

describe('Phone-first copy limits', () => {
  it('bounds every generated field in the JSON schema', () => {
    type JsonField = { maxLength?: number; items?: JsonField; properties?: Record<string, JsonField> };
    const s = AI_CONTENT_JSON_SCHEMA.properties as unknown as Record<string, JsonField>;
    expect(s.headline?.maxLength).toBe(MOBILE_COPY_LIMITS.headline);
    expect(s.subheadline?.maxLength).toBe(MOBILE_COPY_LIMITS.subheadline);
    expect(s.tagline?.maxLength).toBe(MOBILE_COPY_LIMITS.tagline);
    expect(s.story?.maxLength).toBe(MOBILE_COPY_LIMITS.story);
    expect(s.services?.items?.maxLength).toBe(MOBILE_COPY_LIMITS.service);
    expect(s.menu?.items?.properties?.items?.items?.properties?.desc?.maxLength).toBe(MOBILE_COPY_LIMITS.menuDesc);
    expect(s.faq?.items?.properties?.a?.maxLength).toBe(MOBILE_COPY_LIMITS.faqA);
    expect(s.steps?.items?.properties?.text?.maxLength).toBe(MOBILE_COPY_LIMITS.stepText);
  });

  it('flags copy that is too long for a 390px screen', () => {
    expect(mobileCopyIssue(ai)).toBeNull();
    expect(mobileCopyIssue({ ...ai, story: 'x'.repeat(MOBILE_COPY_LIMITS.story + 1) })).toContain('storia');
    expect(mobileCopyIssue({ ...ai, headline: 'x'.repeat(MOBILE_COPY_LIMITS.headline + 1) })).toContain('titolo');
    expect(mobileCopyIssue({ ...ai, faq: [{ q: 'q', a: 'x'.repeat(MOBILE_COPY_LIMITS.faqA + 1) }, ...ai.faq.slice(1)] })).toContain('risposta 1');
  });
});
