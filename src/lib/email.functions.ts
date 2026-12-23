import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { getRequest } from '@tanstack/react-start/server';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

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
    const { deliverLeadEmail } = await import('./email.server');
    return deliverLeadEmail(context.supabase, context.userId, data, new URL(getRequest().url).origin);
  });
