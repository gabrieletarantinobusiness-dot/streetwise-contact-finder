import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { getRequest } from '@tanstack/react-start/server';
import { firecrawlFetch } from './firecrawl-fetch';
import { EMAIL_DAILY_LIMIT, htmlFromText, requireEmailAccess } from './email-message';
import { vercelSiteUrl } from './vercel';

const GATEWAY = 'https://connector-gateway.lovable.dev/brevo';

// Every Brevo call goes through the connector gateway: the Lovable key plus the
// connection key, never the provider credentials themselves.
async function brevoFetch(path: string, init: RequestInit, retries = 4) {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const brevoKey = process.env['BREVO_API_KEY'];
  if (!lovableKey || !brevoKey) throw new Error('Invio email non configurato in questo progetto.');
  return firecrawlFetch(`${GATEWAY}${path}`, {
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

// Only allowlisted accounts may send. The server builds the HTML itself (escaped) and only sends
// to an address saved on one of the caller's own CRM leads, within a server-side daily cap.
export const sendOutreachEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        leadId: z.string().trim().min(1).max(300),
        to: z.string().trim().max(200).refine((v) => EMAIL_RE.test(v), 'Indirizzo email non valido'),
        subject: z.string().trim().min(3).max(150),
        text: z.string().trim().min(10).max(20000),
        previewUrl: z.string().trim().max(20000).url(),
        provider: z.enum(['brevo', 'gmail']).default('brevo'),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Server-side allowlist (no client writes): signing up alone never grants use of the owner's mail accounts.
    const { data: access, error: accessError } = await supabase.from('outreach_email_access').select('user_id').eq('user_id', userId).maybeSingle();
    requireEmailAccess(!accessError && !!access);
    const preview = new URL(data.previewUrl);
    const origin = new URL(getRequest().url).origin;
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

    if (data.provider === 'gmail') {
      const messageId = await gmailSend(data.to, data.subject, htmlFromText(data.text, preview.href, name), data.text);
      await supabase.from('email_sends').insert({ user_id: userId, lead_id: data.leadId, recipient: data.to });
      return { ok: true as const, messageId };
    }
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
    await supabase.from('email_sends').insert({ user_id: userId, lead_id: data.leadId, recipient: data.to });
    const json = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true as const, messageId: typeof json.messageId === 'string' ? json.messageId : null };
  });
