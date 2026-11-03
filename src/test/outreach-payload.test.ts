import { describe, expect, it } from 'vitest';
import { outreachPayload } from '@/lib/outreach-payload';
import { decodePreview } from '@/lib/site-preview';
import type { Lead } from '@/lib/leads-data';

const lead: Lead = {
  id: 'pizzeria-test', name: 'Pizzeria del Centro', category: 'Ristoranti & Pizzerie',
  address: 'Via Roma 12', city: 'Roma', lat: 41.9, lng: 12.5, rating: 4.5, reviews: 42,
  emails: ['attivita@example.it'],
};

describe('one-click Brevo payload', () => {
  it('sends to the selected lead’s email', () => {
    expect(outreachPayload(lead, 'https://app.test').to).toBe('attivita@example.it');
  });

  it('embeds the selected business’s site draft in both email formats', () => {
    const payload = outreachPayload(lead, 'https://app.test');
    const match = payload.text.match(/https:\/\/app\.test\/anteprima\?d=([^\s]+)/);
    expect(match).not.toBeNull();
    const encoded = match?.[1];
    if (!encoded) throw new Error('Missing preview link');
    expect(decodePreview(encoded)).toMatchObject({ n: 'Pizzeria del Centro', a: 'Via Roma 12', t: 'Roma' });
    expect(payload.html).toContain(`href="https://app.test/anteprima?d=${encoded}"`);
  });

  it('generates a different business preview for each recipient', () => {
    const other = { ...lead, id: 'other', name: 'Pizzeria Due', emails: ['due@example.it'] };
    const a = outreachPayload(lead, 'https://app.test');
    const b = outreachPayload(other, 'https://app.test');
    expect(b.to).toBe('due@example.it');
    expect(b.text).not.toBe(a.text);
    expect(b.html).not.toBe(a.html);
  });
});