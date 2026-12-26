import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { EMAIL_DAILY_LIMIT, htmlFromText, requireEmailAccess } from './email-message';
import { vercelSiteUrl } from './vercel';

const GATEWAY = 'https://connector-gateway.lovable.dev/brevo';

async function retryFetch(url: string, init: RequestInit, retries = 4): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, init);
    if (res.status !== 429 || attempt >= retries) return res;
    const after = Number(res.headers.get('retry-after'));
    const wait = Number.isFinite(after) && after > 0 ? Math.min(after * 1000, 15000) : 1500 * 2 ** attempt;
    await res.body?.cancel().catch(() => {});
    await new Promise((r) => setTimeout(r, wait + Math.random() * 500));
  }
}

// Every Brevo call goes through the connector gateway: the Lovable key plus the
// connection key, never the provider credentials themselves.
async function brevoFetch(path: string, init: RequestInit, retries = 4) {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const brevoKey = process.env['BREVO_API_KEY'];
  if (!lovableKey || !brevoKey) throw new Error('Invio email non configurato in questo progetto.');
  return retryFetch(`${GATEWAY}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${lovableKey}`,
      'X-Connection-Api-Key': brevoKey,
      ...(init.headers ?? {}),
    },
  }, retries);
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

interface BrevoSender { email?: string; name?: string; active?: boolean }

// Brevo only accepts senders that were verified in the account, so ask the
// account which one to use instead of hardcoding an address.
async function pickSender() {
  const res = await brevoFetch('/senders?limit=10', { method: 'GET' });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Brevo senders [${res.status}]: ${body}`);
    throw new Error(`Non riesco a leggere i mittenti di Brevo (${res.status}).`);
  }
  const json = (await res.json().catch(() => ({}))) as { senders?: BrevoSender[] };
  const sender = (json.senders ?? []).find((s) => s.active !== false && EMAIL_RE.test(s.email ?? ''));
  if (!sender?.email) throw new Error('Nessun mittente verificato in Brevo: aggiungine uno nelle impostazioni di Brevo.');
  const raw = sender.name?.trim();
  return { email: sender.email, name: raw && raw !== 'None' ? raw : 'Siti web per attività locali' };
}

const b64 = (v: string) => btoa(Array.from(new TextEncoder().encode(v), (b) => String.fromCharCode(b)).join(''));
const mimeHeader = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

// Sends from the connected Gmail account through the connector gateway.
async function gmailSend(to: string, subject: string, html: string, text: string) {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const gmailKey = process.env['GOOGLE_MAIL_API_KEY'];
  if (!lovableKey || !gmailKey) throw new Error('Gmail non è collegato a questo progetto.');
  const boundary = `lh_${crypto.randomUUID()}`;
  const mime = [
    `To: ${to}`,
    `Subject: ${mimeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', b64(text),
    `--${boundary}`, 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', b64(html),
    `--${boundary}--`, '',
  ].join('\r\n');
  const raw = b64(mime).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const res = await fetch('https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': gmailKey },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    console.error(`Gmail send [${res.status}]: ${await res.text()}`);
    throw new Error(`Gmail ha rifiutato l'invio (${res.status}).`);
  }
  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return typeof json.id === 'string' ? json.id : null;
}

export interface LeadEmail { leadId: string; to: string; subject: string; text: string; previewUrl: string; provider: 'brevo' | 'gmail' }

// Shared by the CRM buttons and the approval queue. Only allowlisted accounts may send; the HTML is
// built here (escaped) and goes only to an address saved on one of the user's own CRM leads, within
// the daily cap. Every query is scoped to userId, so it is safe with the user's or the admin client.
// The sent-email history is written only here with the service client (the browser cannot insert rows):
// the row is claimed before sending, and its unique (user, lead) key allows one first email per lead.
export async function deliverLeadEmail(supabase: SupabaseClient<Database>, userId: string, data: LeadEmail, origin: string, writer?: SupabaseClient<Database>) {
    // Server-side allowlist (no client writes): signing up alone never grants use of the owner's mail accounts.
    const { data: access, error: accessError } = await supabase.from('outreach_email_access').select('user_id').eq('user_id', userId).maybeSingle();
    requireEmailAccess(!accessError && !!access);
    const preview = new URL(data.previewUrl);
    const h = preview.hostname;
    const trusted = preview.origin === origin || (preview.protocol === 'https:' && (h.endsWith('.lovable.app') || h.endsWith('.lovableproject.com')));
    const vercelUrl = vercelSiteUrl(preview.href);
    if (vercelUrl) {
      const { data: publication, error: publicationError } = await supabase.from('vercel_publications').select('published_url').eq('user_id', userId).eq('lead_id', data.leadId).maybeSingle();
      if (publicationError || vercelSiteUrl(publication?.published_url) !== vercelUrl) throw new Error("Puoi inviare solo il sito Vercel pubblicato per questo lead.");
    } else {
      if (!trusted || !/^\/p\/[a-f0-9]{32}$/.test(preview.pathname)) throw new Error("Usa il nuovo link breve dell’anteprima dal CRM.");
      const { data: previewRow, error: previewError } = await supabase.from('preview_links').select('lead_id').eq('user_id', userId).eq('lead_id', data.leadId).eq('access_token', preview.pathname.slice(3)).maybeSingle();
      if (previewError || !previewRow) throw new Error("Anteprima non disponibile: riprova tra qualche secondo.");
    }

    const { data: row, error } = await supabase.from('crm_leads').select('data').eq('user_id', userId).eq('lead_id', data.leadId).maybeSingle();
    if (error) { console.error('crm lead lookup', error); throw new Error('Lead non trovato nel CRM.'); }
    const lead = row?.data as { name?: unknown; emails?: unknown } | undefined;
    const emails = Array.isArray(lead?.emails) ? lead.emails.filter((e): e is string => typeof e === 'string').map((e) => e.trim().toLowerCase()) : [];
    if (!lead || !emails.includes(data.to.toLowerCase())) throw new Error("Puoi inviare solo agli indirizzi salvati sul lead nel CRM.");
    const name = typeof lead.name === 'string' ? lead.name.slice(0, 200) : 'la vostra attività';

    const since = new Date(); since.setUTCHours(0, 0, 0, 0);
    const { count, error: countErr } = await supabase.from('email_sends').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('sent_at', since.toISOString());
    if (countErr) { console.error('email quota', countErr); throw new Error('Impossibile verificare il limite giornaliero.'); }
    if ((count ?? 0) >= EMAIL_DAILY_LIMIT) throw new Error(`Limite di ${EMAIL_DAILY_LIMIT} email raggiunto: riprova domani.`);

    const admin = writer ?? (await import('@/integrations/supabase/client.server')).supabaseAdmin;
    const { data: claim, error: claimError } = await admin.from('email_sends').insert({ user_id: userId, lead_id: data.leadId, recipient: data.to }).select('id').maybeSingle();
    if (claimError?.code === '23505') throw new Error('A questo lead è già stata inviata un’email.');
    if (claimError || !claim) { console.error('email claim', claimError?.message); throw new Error('Impossibile registrare l’invio: riprova.'); }
    // A failed send frees the lead again, so it can be retried.
    const release = async () => { const { error: e } = await admin.from('email_sends').delete().eq('id', claim.id).eq('user_id', userId); if (e) console.error('email claim release', e.message); };

    if (data.provider === 'gmail') {
      try {
        const messageId = await gmailSend(data.to, data.subject, htmlFromText(data.text, preview.href, name), data.text);
        return { ok: true as const, messageId };
      } catch (e) { await release(); throw e; }
    }
    try {
    const sender = await pickSender();
    const res = await brevoFetch('/smtp/email', {
      method: 'POST',
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: data.to }],
        subject: data.subject,
        htmlContent: htmlFromText(data.text, preview.href, name),
        textContent: data.text,
      }),
    });
    if (!res.ok) {
      console.error(`Brevo send [${res.status}]: ${await res.text()}`);
      throw new Error(`Brevo ha rifiutato l'invio (${res.status}).`);
    }
    const json = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true as const, messageId: typeof json.messageId === 'string' ? json.messageId : null };
    } catch (e) { await release(); throw e; }
}
