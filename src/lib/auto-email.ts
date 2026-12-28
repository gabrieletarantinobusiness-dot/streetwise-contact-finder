import { crm } from './crm-store';
import type { FoundEmail } from './free-emails';
import { mergeFound } from './free-emails';
import type { ProviderAttempt } from './email-discovery';
import type { Lead } from './leads-data';
import { recordEmailLookups, remainingEmailLookupsToday } from './email-scan-quota';

interface LookupInput {
  name: string;
  city: string;
  category?: string;
  osmId?: string;
  listingUrl?: string;
  facebook?: string;
  instagram?: string;
  website?: string;
  skipProviders?: string[];
}
interface LookupResult { found: FoundEmail[]; attempts: ProviderAttempt[]; retryable: boolean; website?: string; websiteCheck?: 'found' | 'none'; pgWebsiteChecked?: boolean }
export type EmailLookupFn = (args: { data: LookupInput }) => Promise<LookupResult>;
export type AutoEmailStatus = 'found' | 'none' | 'retry' | 'quota' | 'pending' | 'already';

const inFlight = new Set<string>();
const exhaustedProviders = new Set<string>();

export function emailLookupInput(lead: Lead): LookupInput {
  return {
    name: lead.name,
    city: lead.city,
    category: lead.category,
    ...(lead.osmId ? { osmId: lead.osmId } : {}),
    ...(lead.source === 'pg' && lead.listingUrl && !lead.pgWebsiteChecked ? { listingUrl: lead.listingUrl } : {}),
    ...(lead.facebook ? { facebook: lead.facebook } : {}),
    ...(lead.instagram ? { instagram: lead.instagram } : {}),
    ...(lead.website ? { website: lead.website } : {}),
    ...(exhaustedProviders.size ? { skipProviders: [...exhaustedProviders] } : {}),
  };
}

/** One automatic lookup per saved lead, shared by the finder and CRM mount. */
export async function discoverLeadEmailAutomatically(lead: Lead, findFree: EmailLookupFn): Promise<{ status: AutoEmailStatus; patch?: Partial<Lead>; attempts: ProviderAttempt[] }> {
  if (lead.emails?.length) return { status: 'already', attempts: [] };
  if (inFlight.has(lead.id)) return { status: 'pending', attempts: [] };
  if (remainingEmailLookupsToday() < 1) return { status: 'quota', attempts: [] };
  inFlight.add(lead.id);
  recordEmailLookups(1);
  try {
    const result = await findFree({ data: emailLookupInput(lead) });
    result.attempts.filter(a => a.status === 'exhausted').forEach(a => exhaustedProviders.add(a.provider));
    const now = new Date().toISOString();
    const merged = mergeFound(lead.emails, lead.emailSources, result.found);
    const patch: Partial<Lead> = {
      ...merged,
      freeEmailCheckedAt: now,
      emailLookupCheckedAt: now,
      emailLookupComplete: !result.retryable,
      ...(result.website ? { website: result.website } : {}),
      ...(result.websiteCheck ? { websiteCheck: result.websiteCheck } : {}),
      ...(result.pgWebsiteChecked ? { pgWebsiteChecked: true } : {}),
    };
    crm.update(lead.id, patch);
    return { status: result.found.length ? 'found' : result.retryable ? 'retry' : 'none', patch, attempts: result.attempts };
  } catch {
    const patch: Partial<Lead> = { emailLookupCheckedAt: new Date().toISOString(), emailLookupComplete: false };
    crm.update(lead.id, patch);
    return { status: 'retry', patch, attempts: [] };
  } finally {
    inFlight.delete(lead.id);
  }
}
