import { describe, expect, it } from 'vitest';
import { apifyCategory, apifyLead, apifyLeads } from '@/lib/apify-data';

const place = {
  title: 'Pizzeria Vera', address: 'Via Roma 1, Palermo', city: 'Palermo',
  location: { lat: 38.1, lng: 13.3 }, phone: '+39 091 123456', website: 'https://pizzeriavera.it',
  url: 'https://www.google.com/maps/place/pizzeria-vera', placeId: 'real-place-id',
  totalScore: 4.6, reviewsCount: 123, categoryName: 'Pizza restaurant',
};

describe('Apify Google Maps leads', () => {
  it('keeps real listing contacts, rating and source without managed Google calls', () => {
    const lead = apifyLead(place, 'Palermo', []);
    expect(lead).toMatchObject({ id: 'apify:real-place-id', source: 'apify', placeId: 'real-place-id', phone: '+39 091 123456', website: 'https://pizzeriavera.it', rating: 4.6 });
    expect(lead?.reviews).toBe(123);
    expect(lead?.category).toBe('Ristoranti & Pizzerie');
  });

  it('bounds and deduplicates actor results at 100 leads', () => {
    const rows = Array.from({ length: 110 }, (_, i) => ({ ...place, placeId: i === 1 ? 'place-0' : `place-${i}` }));
    expect(apifyLeads(rows, 'Palermo', [])).toHaveLength(100);
  });

  it('uses the selected category and drops closed or unlocated places', () => {
    expect(apifyCategory({ categoryName: 'Hair salon' }, [])).toBe('Parrucchieri & Barbieri');
    expect(apifyLead({ ...place, categoryName: '' }, 'Palermo', ['Bar'])?.category).toBe('Bar');
    expect(apifyLead({ ...place, permanentlyClosed: true }, 'Palermo', [])).toBeNull();
    const { location: _location, ...withoutLocation } = place;
    expect(apifyLead(withoutLocation, 'Palermo', [])).toBeNull();
  });
});
