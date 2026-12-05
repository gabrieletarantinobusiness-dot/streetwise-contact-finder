import { expect, it } from 'vitest';
import { previewLink } from '@/lib/crm-store';
import { isPreviewToken, PUBLIC_ORIGIN } from '@/lib/short-link';
import type { Lead } from '@/lib/leads-data';

const lead = {
  id: 'lead-preview-button',
  name: 'Officina Moderna',
  category: 'Meccanici & Carrozzerie',
  city: 'Palermo',
  address: 'Via Roma 1, Palermo',
  lat: 38.1157,
  lng: 13.3615,
  rating: 0,
  reviews: 0,
} as Lead;

it('opens owner previews on the published site with a stable short public link', () => {
  const url = previewLink(lead, 'owner-user-id');
  const parsed = new URL(url);

  expect(parsed.origin).toBe(PUBLIC_ORIGIN);
  expect(parsed.hostname).toBe('streetwise-contact-finder.lovable.app');
  expect(isPreviewToken(parsed.pathname.slice(3))).toBe(true);
  expect(previewLink(lead, 'owner-user-id')).toBe(url);
});
