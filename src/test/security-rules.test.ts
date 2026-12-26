import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { csvCell } from '@/lib/csv';
import { requireOwnDiscordServer } from '@/lib/discord-data';
import { claimEmailLookup } from '@/lib/email-lookup-quota.server';
import { deliverLeadEmail } from '@/lib/email.server';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('spreadsheet exports', () => {
  it('opens formulas from public listings as plain text', () => {
    expect(csvCell('=HYPERLINK("http://x","Bar")')).toBe(`"'=HYPERLINK(""http://x"",""Bar"")"`);
    expect(csvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(csvCell(' +cmd|x')).toBe(`"' +cmd|x"`);
    expect(csvCell('-2+A1')).toBe(`"'-2+A1"`);
  });
  it('leaves names, numbers and phone numbers as they are', () => {
    expect(csvCell('Bar "Da Mario"')).toBe('"Bar ""Da Mario"""');
    expect(csvCell('+39 091 123 4567')).toBe('"+39 091 123 4567"');
    expect(csvCell(4.6)).toBe('"4.6"');
    expect(csvCell(undefined)).toBe('""');
  });
});

describe('Discord destination', () => {
  it('accepts only a server owned by the owner of the bot', () => {
    expect(() => requireOwnDiscordServer('1', '1')).not.toThrow();
    expect(() => requireOwnDiscordServer('2', '1')).toThrow('proprietario');
    expect(() => requireOwnDiscordServer(undefined, '1')).toThrow();
  });
});

describe('daily contact-search limit', () => {
  const admin = (data: unknown, error: unknown = null) => ({ rpc: vi.fn().mockResolvedValue({ data, error }) }) as unknown as SupabaseClient<Database>;
  it('is counted on the server with the limit of 300', async () => {
    const db = admin(true);
    await expect(claimEmailLookup(db, 'u1')).resolves.toBeUndefined();
    expect(db.rpc).toHaveBeenCalledWith('claim_email_lookup', { _user_id: 'u1', _limit: 300 });
  });
  it('stops the search when the limit is reached or cannot be checked', async () => {
    await expect(claimEmailLookup(admin(false), 'u1')).rejects.toThrow('Limite di 300');
    await expect(claimEmailLookup(admin(null, { message: 'down' }), 'u1')).rejects.toThrow('Impossibile');
  });
});

describe('one first email per lead', () => {
  // Minimal stand-in for the query builder: every chain resolves to the result set for its table.
  function db(results: Record<string, unknown>, calls: string[] = []) {
    const from = (table: string) => {
      let op = 'select';
      const chain: Record<string, unknown> = new Proxy({}, {
        get: (_t, key: string) => {
          if (key === 'then') return (ok: (v: unknown) => unknown) => { calls.push(`${table}.${op}`); return Promise.resolve(results[`${table}.${op}`] ?? { data: null, error: null }).then(ok); };
          return (..._args: unknown[]) => { if (key === 'insert' || key === 'delete') op = key; return chain; };
        },
      });
      return chain;
    };
    return { from } as unknown as SupabaseClient<Database>;
  }
  const token = 'a'.repeat(32);
  const base = {
    'outreach_email_access.select': { data: { user_id: 'u1' }, error: null },
    'preview_links.select': { data: { lead_id: 'l1' }, error: null },
    'crm_leads.select': { data: { data: { name: 'Bar', emails: ['bar@example.com'] } }, error: null },
    'email_sends.select': { count: 0, error: null },
  };
  const mail = { leadId: 'l1', to: 'bar@example.com', subject: 'Una bozza', text: 'Buongiorno, ecco la bozza.', previewUrl: `https://app.lovable.app/p/${token}`, provider: 'gmail' as const };

  it('refuses a second email to the same lead without contacting the mail service', async () => {
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    const client = db({ ...base, 'email_sends.insert': { data: null, error: { code: '23505', message: 'duplicate' } } });
    await expect(deliverLeadEmail(client, 'u1', mail, 'https://app.lovable.app', client)).rejects.toThrow('già stata inviata');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('frees the lead again when the send fails', async () => {
    vi.stubEnv('LOVABLE_API_KEY', 'k'); vi.stubEnv('GOOGLE_MAIL_API_KEY', 'k');
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response('no', { status: 500 })));
    const calls: string[] = [];
    const client = db({ ...base, 'email_sends.insert': { data: { id: 'row1' }, error: null } }, calls);
    await expect(deliverLeadEmail(client, 'u1', mail, 'https://app.lovable.app', client)).rejects.toThrow('Gmail');
    expect(calls).toContain('email_sends.delete');
  });
});
