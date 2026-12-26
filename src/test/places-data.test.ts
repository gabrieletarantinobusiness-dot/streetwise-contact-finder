import { describe, expect, it } from 'vitest';
import { isHotLead, leadScore, whatsappFollowUpUrl, whatsappUrl, type Lead } from '@/lib/leads-data';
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
