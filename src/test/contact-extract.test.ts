import { describe, expect, it } from 'vitest';
import { extractContacts, mergeContacts, normalizeWebResults } from '@/lib/contact-extract';

describe('Public business contacts', () => {
  it('extracts Italian landlines and mobiles without duplicates', () => {
    expect(extractContacts('Tel +39 06-5800919, mobile 333 123 4567, tel 06-5800919', []).phones).toEqual(['065800919', '3331234567']);
  });
  it('rejects digit strings that are not complete phone numbers', () => {
    expect(extractContacts('000333123456789999 123456789123456', []).phones).toEqual([]);
  });
  it('extracts email links and excludes asset or placeholder addresses', () => {
    expect(extractContacts('INFO@PIZZERIA.IT logo@2x.png fake@example.com', ['mailto:prenota@pizzeria.it']).emails).toEqual(['info@pizzeria.it', 'prenota@pizzeria.it']);
  });
  it('finds social profiles but not share endpoints or posts', () => {
    const contacts = extractContacts('https://www.instagram.com/pizzeriamario/', ['https://www.facebook.com/sharer.php', 'https://www.facebook.com/pizzeriamario/', 'https://www.instagram.com/p/123']);
    expect(contacts.facebook).toBe('https://www.facebook.com/pizzeriamario/');
    expect(contacts.instagram).toBe('https://www.instagram.com/pizzeriamario/');
  });
  it('merges discoveries with existing public contacts', () => {
    expect(mergeContacts({ emails: ['INFO@PIZZERIA.IT'], phones: ['+39 333 1234567'], ownerPhones: [] }, { emails: ['info@pizzeria.it'], phones: ['3331234567'], ownerPhones: [] })).toEqual({ emails: ['info@pizzeria.it'], phones: ['3331234567'], ownerPhones: [] });
  });
  it('handles current and legacy Firecrawl results and rejects unsafe links', () => {
    const web = [{ url: 'https://pizzeria.it', title: 'Pizzeria' }, { url: 'javascript:alert(1)' }, { url: null }];
    expect(normalizeWebResults({ data: { web } })).toEqual(normalizeWebResults({ data: web }));
    expect(normalizeWebResults({ data: { web } })).toEqual([{ url: 'https://pizzeria.it/', title: 'Pizzeria', description: '' }]);
    expect(normalizeWebResults({ data: null })).toEqual([]);
  });
});