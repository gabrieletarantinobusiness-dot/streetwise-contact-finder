import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const generateSiteContent = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    name: z.string().trim().min(2).max(200), category: z.string().trim().min(2).max(100),
    city: z.string().trim().min(1).max(200), address: z.string().trim().max(300).optional(),
  }).parse(input))
  .handler(async ({ data }) => {
    const { writeContent } = await import('./ai-content.server');
    try { return { content: await writeContent(data), error: null }; }
    catch (e) { console.error('AI site content failed', e); return { content: null, error: 'Testi su misura non disponibili ora: uso i testi standard.' }; }
  });
