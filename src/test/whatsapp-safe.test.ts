import { describe, expect, it } from 'vitest';
import { whatsappSafe, whatsappUrl, type Lead } from '@/lib/leads-data';
const base = { id: 'x', name: 'Pizzeria', category: 'Ristoranti & Pizzerie', address: '', city: 'Palermo', lat: 0, lng: 0, rating: 0, reviews: 0 } as Lead;
describe('Solo Cellulari / WhatsApp sicuro', () => {
  it('excludes landlines', () => { expect(whatsappSafe({ ...base, phone: '091 611 2233' })).toBeUndefined(); });
  it('accepts a mobile starting with 3, even among extra numbers', () => {
    expect(whatsappSafe({ ...base, phone: '+39 091 6112233', extraPhones: ['+39 333 1234567'] })).toEqual({ phone: '3331234567', verified: false });
  });
  it('marks a listed WhatsApp number as verified and uses it for the button', () => {
    const l = { ...base, phone: '091 6112233', whatsapp: '347 1112222' };
    expect(whatsappSafe(l)).toEqual({ phone: '3471112222', verified: true });
    expect(whatsappUrl(l)).toContain('wa.me/393471112222');
  });
});
