import { expect, it, vi } from 'vitest';
import { isPreviewToken, newPreviewToken } from '@/lib/short-link';

it('uses all 128 random bits, never business or account identifiers', () => {
  const spy = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    if (!(array instanceof Uint8Array)) throw new Error('Wrong random buffer');
    array.set(Array.from({ length: 16 }, (_, i) => i));
    return array;
  });
  expect(newPreviewToken()).toBe('000102030405060708090a0b0c0d0e0f');
  expect(spy).toHaveBeenCalledOnce();
  spy.mockRestore();
});

it('rejects legacy predictable codes and malformed capabilities', () => {
  expect(isPreviewToken('abc123legacy')).toBe(false);
  expect(isPreviewToken('000102030405060708090a0b0c0d0e0f')).toBe(true);
  expect(isPreviewToken('g'.repeat(32))).toBe(false);
  expect(isPreviewToken('a'.repeat(31))).toBe(false);
});