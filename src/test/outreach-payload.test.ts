import { describe, expect, it } from 'vitest';
import { outreachPayload } from '@/lib/outreach-payload';
import type { Lead } from '@/lib/leads-data';

const lead: Lead = {
  id: 'pizzeria-test', name: 'Pizzeria del Centro', category: 'Ristoranti & Pizzerie',
  address: 'Via Roma 12', city: 'Roma', lat: 41.9, lng: 12.5, rating: 4.5, reviews: 42,
  emails: ['attivita@example.it'],
};
const link = 'https://app.test/p/000102030405060708090a0b0c0d0e0f';

describe('one-click Brevo payload', () => {
  it('sends to the selected lead’s email', () => {
    expect(outreachPayload(lead, 'https://app.test', link).to).toBe('attivita@example.it');
  });

  it('prepares the selected business’s preview and links it in both email formats', () => {
    const payload = outreachPayload(lead, 'https://app.test', link);
    expect(payload.previewUrl).toBe(link);
    expect(new URL(payload.previewUrl).searchParams.has('d')).toBe(false);
    expect(payload.text).toContain(payload.previewUrl);
    expect(payload.html).toContain(`href="${payload.previewUrl}"`);
  });

  it('generates a different business preview for each recipient', () => {
    const other = { ...lead, id: 'other', name: 'Pizzeria Due', emails: ['due@example.it'] };
    const a = outreachPayload(lead, 'https://app.test', link);
    const b = outreachPayload(other, 'https://app.test', 'https://app.test/p/111102030405060708090a0b0c0d0e0f');
    expect(b.to).toBe('due@example.it');
    expect(b.previewUrl).not.toBe(a.previewUrl);
  });
  it('never falls back to unrevocable embedded URLs', () => {
    expect(() => outreachPayload(lead, 'https://app.test')).toThrow();
    expect(() => outreachPayload(lead, 'https://app.test', 'https://app.test/anteprima?d=anything')).toThrow();
  });
});