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
