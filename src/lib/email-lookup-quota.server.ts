import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { EMAIL_LOOKUP_DAILY_LIMIT } from './email-scan-quota';

/** The browser counter is only a hint: the daily contact-search cap is counted here, per account. */
export async function claimEmailLookup(admin: SupabaseClient<Database>, userId: string) {
  const { data, error } = await admin.rpc('claim_email_lookup', { _user_id: userId, _limit: EMAIL_LOOKUP_DAILY_LIMIT });
  if (error) { console.error('email lookup quota', error.message); throw new Error('Impossibile verificare il limite giornaliero delle ricerche.'); }
  if (data !== true) throw new Error(`Limite di ${EMAIL_LOOKUP_DAILY_LIMIT} ricerche contatti al giorno raggiunto: riprova domani.`);
}
