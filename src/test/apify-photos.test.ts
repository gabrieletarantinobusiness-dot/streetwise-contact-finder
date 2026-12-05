import { describe, expect, it } from 'vitest';
import { apifyLead } from '@/lib/apify-data';

const base = { title: 'Pizzeria Test', location: { lat: 38.1, lng: 13.3 }, city: 'Palermo' };

describe('apify real photos', () => {
  it('keeps real https listing photos on the lead', () => {
    const l = apifyLead({ ...base, imageUrl: 'https://lh3.googleusercontent.com/a.jpg', imageUrls: ['https://lh3.googleusercontent.com/a.jpg', 'http://x/b.jpg'] }, 'Palermo', ['Ristoranti & Pizzerie']);
    expect(l?.place?.photos).toEqual(['https://lh3.googleusercontent.com/a.jpg']);
  });
  it('adds no photos when the listing has none', () => {
    expect(apifyLead(base, 'Palermo', ['Ristoranti & Pizzerie'])?.place).toBeUndefined();
  });
});
