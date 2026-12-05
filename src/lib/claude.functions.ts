import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const askCoach = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    mode: z.enum(['reply', 'script', 'advice']),
    text: z.string().trim().max(2000).optional(),
    lead: z.object({
      name: z.string().trim().min(1).max(200), category: z.string().trim().max(100), city: z.string().trim().max(200),
      hasWebsite: z.boolean(), rating: z.number().optional(), reviews: z.number().optional(), previewUrl: z.string().url().max(20000).optional(),
    }),
  }).refine((d) => d.mode !== 'reply' || !!d.text, 'Incolla la risposta del titolare').parse(input))
  .handler(async ({ data }) => {
    const { coach } = await import('./claude.server');
    try { return { text: await coach(data.mode, data.lead, data.text), error: null }; }
    catch (e) { console.error('Claude coach failed', e); return { text: null, error: 'Claude non è disponibile ora, riprova tra poco.' }; }
  });
