import { describe, expect, it } from 'vitest';
import { instagramDmUrl, instagramHandle, instagramPitch } from '@/lib/instagram';
describe('Instagram DM', () => {
  it('reads the handle from URLs and @handles, ignoring post links', () => {
    expect(instagramHandle('https://www.instagram.com/pizzeria.nonna/?hl=it')).toBe('pizzeria.nonna');
    expect(instagramHandle('@bar_roma')).toBe('bar_roma');
    expect(instagramHandle('https://instagram.com/p/Cx12')).toBeUndefined();
    expect(instagramDmUrl('bar_roma')).toBe('https://ig.me/m/bar_roma');
  });
  it('includes the preview link and differs between leads', () => {
    const base = { name: 'Nonna', category: 'Bar' as const, city: 'Palermo' };
    const all = [0, 1, 2, 3].map((v) => instagramPitch({ ...base, id: 'x', messageVariant: v }, 'https://x/anteprima?d=1'));
    all.forEach((m) => expect(m).toContain('https://x/anteprima?d=1'));
    expect(new Set(all).size).toBe(4);
  });
});
