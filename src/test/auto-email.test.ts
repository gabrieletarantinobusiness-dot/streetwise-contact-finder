import { beforeEach, describe, expect, it, vi } from 'vitest';
import { discoverLeadEmailAutomatically, emailLookupInput, type EmailLookupFn } from '@/lib/auto-email';
import { crm } from '@/lib/crm-store';
import { recordEmailLookups } from '@/lib/email-scan-quota';
import type { Lead } from '@/lib/leads-data';

const lead: Lead = {
  id: 'pg:auto-email-test', name: 'Pizzeria Automatica', category: 'Ristoranti & Pizzerie',
  address: 'Via Roma 1', city: 'Palermo', lat: 38.1, lng: 13.3, rating: 0, reviews: 0,
  source: 'pg', listingUrl: 'https://www.paginegialle.it/pizzeria-automatica',
};

beforeEach(() => { localStorage.clear(); crm.remove(lead.id); crm.add(lead); });

describe('automatic email discovery on CRM save', () => {
  it('saves a discovered directory website even if no email is found', async () => {
    const finder = vi.fn<EmailLookupFn>(async () => ({ found: [], attempts: [], retryable: false,
      website: 'https://automatica.it', websiteCheck: 'found', pgWebsiteChecked: true }));
    const result = await discoverLeadEmailAutomatically(lead, finder);
    expect(result.patch).toMatchObject({ website: 'https://automatica.it', websiteCheck: 'found', pgWebsiteChecked: true });
    expect(emailLookupInput({ ...lead, pgWebsiteChecked: true }).listingUrl).toBeUndefined();
  });
  it('deduplicates concurrent runs and saves the published email with its source', async () => {
    let resolve!: (value: Awaited<ReturnType<EmailLookupFn>>) => void;
    const finder = vi.fn<EmailLookupFn>(() => new Promise((r) => { resolve = r; }));
    const first = discoverLeadEmailAutomatically(lead, finder);
    const second = await discoverLeadEmailAutomatically(lead, finder);
    expect(second.status).toBe('pending');
    expect(finder).toHaveBeenCalledTimes(1);
    resolve({ found: [{ email: 'info@automatica.it', source: lead.listingUrl! }], attempts: [], retryable: false });
    const result = await first;
    expect(result.status).toBe('found');
    const saved = JSON.parse(localStorage.getItem('leadhunter-crm-v1') ?? '[]')[0];
    expect(saved.emails).toEqual(['info@automatica.it']);
    expect(saved.emailSources['info@automatica.it']).toBe(lead.listingUrl);
  });

  it('does not call providers after the 300-lead daily allowance', async () => {
    recordEmailLookups(300);
    const finder = vi.fn<EmailLookupFn>();
    const result = await discoverLeadEmailAutomatically(lead, finder);
    expect(result.status).toBe('quota');
    expect(finder).not.toHaveBeenCalled();
  });

  it('marks a successful empty search complete without inventing an address', async () => {
    const finder = vi.fn<EmailLookupFn>(async () => ({ found: [], attempts: [], retryable: false }));
    const result = await discoverLeadEmailAutomatically(lead, finder);
    expect(result.status).toBe('none');
    const saved = JSON.parse(localStorage.getItem('leadhunter-crm-v1') ?? '[]')[0];
    expect(saved.emails).toEqual([]);
    expect(saved.emailLookupComplete).toBe(true);
  });
});
