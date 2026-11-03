import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { firecrawlFetch } from './firecrawl-fetch';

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

export const sendOutreachEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        to: z.string().trim().max(200).refine((v) => EMAIL_RE.test(v), 'Indirizzo email non valido'),
        subject: z.string().trim().min(3).max(150),
        text: z.string().trim().min(10).max(4000),
        html: z.string().trim().min(10).max(30000),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const sender = await pickSender();
    const res = await brevoFetch('/smtp/email', {
      method: 'POST',
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: data.to }],
        subject: data.subject,
        htmlContent: data.html,
        textContent: data.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Brevo send [${res.status}]: ${body}`);
      throw new Error(`Brevo ha rifiutato l'invio (${res.status}): ${body.slice(0, 180)}`);
    }
    const json = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true as const, messageId: typeof json.messageId === 'string' ? json.messageId : null };
  });
