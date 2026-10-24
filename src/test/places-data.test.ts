import { describe, expect, it } from 'vitest';
import { isHotLead, leadScore, mapsUrl, whatsappFollowUpUrl, whatsappUrl, type Lead } from '@/lib/leads-data';
import { toLead } from '@/lib/places-data';
const place = { id: 'ChIJ-real', displayName: { text: 'Business' }, location: { latitude: 41.9, longitude: 12.5 }, primaryType: 'plumber', businessStatus: 'OPERATIONAL' };
describe('Real leads', () => {
  it('preserves real contact values instead of generating contacts', () => {
    const lead = toLead({ ...place, internationalPhoneNumber: '+39 06 1234', websiteUri: 'https://business.it', rating: 4.6, userRatingCount: 73 }, 'Roma');
    expect(lead).toMatchObject({ id: 'ChIJ-real', phone: '+39 06 1234', website: 'https://business.it', rating: 4.6, reviews: 73 });
    expect(toLead(place, 'Roma')?.phone).toBeUndefined();
  });
  it('opens the exact Google listing rather than a name-only search', () => {
    const lead = toLead(place, 'Roma');
    if (!lead) throw new Error('Missing lead');
    expect(new URL(mapsUrl(lead)).searchParams.get('query_place_id')).toBe('ChIJ-real');
    expect(mapsUrl({ ...lead, googleMapsUri: 'https://maps.google.com/?cid=123' })).toBe('https://maps.google.com/?cid=123');
  });
});
describe('Category matching', () => {
  it('ignores businesses that only have the category as a secondary tag', () => {
    const p = { id: 'x', displayName: { text: 'Hotel' }, location: { latitude: 41.9, longitude: 12.5 }, businessStatus: 'OPERATIONAL' };
    expect(toLead({ ...p, primaryType: 'hotel', types: ['hotel', 'restaurant'] }, 'Roma')).toBeNull();
    expect(toLead({ ...p, primaryType: 'pizza_restaurant' }, 'Roma')?.category).toBe('Ristoranti & Pizzerie');
  });
});
const base: Lead = { id: 'x', name: 'Trattoria Da Mario', category: 'Ristoranti & Pizzerie', address: 'Via Roma 1', city: 'Roma', lat: 41.9, lng: 12.5, rating: 4.5, reviews: 32 };
describe('Lead scoring', () => {
  it('ranks a reachable business without a website above one that already has one', () => {
    const noSite = { ...base, phone: '+39 06 5551234' };
    const withSite = { ...base, phone: '+39 06 5551234', website: 'https://mario.it' };
    expect(leadScore(noSite)).toBeGreaterThan(leadScore(withSite));
    expect(isHotLead(noSite)).toBe(true);
    expect(isHotLead(withSite)).toBe(false);
    expect(isHotLead({ ...noSite, phone: undefined })).toBe(false);
    expect(isHotLead({ ...noSite, reviews: 3 })).toBe(false);
  });
});
describe('WhatsApp outreach', () => {
  it('personalizes the first message with name, city and review count', () => {
    const url = whatsappUrl({ ...base, phone: '+39 333 1234567' });
    expect(url.startsWith('https://wa.me/393331234567?text=')).toBe(true);
    const text = decodeURIComponent(url.split('?text=')[1] ?? '');
    expect(text).toContain('Trattoria Da Mario');
    expect(text).toContain('Roma');
    expect(text).toContain('32 recensioni');
  });
  it('skips the review compliment when the business has few reviews', () => {
    const text = decodeURIComponent((whatsappUrl({ ...base, phone: '+39 333 1234567', reviews: 2 }).split('?text=')[1]) ?? '');
    expect(text).not.toContain('recensioni e');
    expect(text).toContain('Trattoria Da Mario');
  });
  it('sends a follow-up message to the same number', () => {
    const url = whatsappFollowUpUrl({ ...base, phone: '+39 333 1234567' });
    expect(url.startsWith('https://wa.me/393331234567?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1] ?? '')).toContain('anteprima');
  });
});
