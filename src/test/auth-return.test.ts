import { expect, it } from 'vitest';
import { authReturnUrl } from '@/lib/auth-return';

it('preserves the owner login and requested preview after authentication', () => {
  const search = '?accesso&next=%2Fanteprima%3Fd%3Dabc';
  expect(authReturnUrl('https://example.com', '/', search)).toBe(`https://example.com/${search}`);
});

it('drops the login query when authentication starts outside the owner login', () => {
  expect(authReturnUrl('https://example.com', '/crm', '?accesso&next=%2Fanteprima')).toBe('https://example.com/');
  expect(authReturnUrl('https://example.com', '/', '?next=%2Fanteprima')).toBe('https://example.com/');
});
