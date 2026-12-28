import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isPreviewPhoto } from '@/lib/preview-custom';

const photoSchema = z.string().max(450_000).refine(
  isPreviewPhoto,
  'Usa un indirizzo HTTPS o un’immagine JPEG, PNG o WebP.',
);

export const enhanceLeadPhotos = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      leadId: z.string().trim().min(1).max(300),
      photos: z.array(photoSchema).min(1).max(6),
      business: z.object({
        name: z.string().trim().min(1).max(200),
        category: z.string().trim().min(1).max(100),
        city: z.string().trim().max(200),
      }),
    }).strict().parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from('crm_leads')
      .select('lead_id')
      .eq('user_id', context.userId)
      .eq('lead_id', data.leadId)
      .maybeSingle();
    if (error || !row) {
      throw new Error('Lead non trovato nel tuo CRM.');
    }
    try {
      const { enhanceBusinessPhotos } = await import('./photo-enhance.server');
      const result = await enhanceBusinessPhotos(data.photos, data.business);
      return {
        photos: result.photos,
        enhanced: result.enhanced,
        error: result.enhanced === 0
          ? 'Non sono riuscito a migliorare le foto ora: mantengo gli originali.'
          : null,
      };
    } catch (e) {
      console.error('enhanceLeadPhotos failed', e);
      return {
        photos: data.photos,
        enhanced: 0,
        error: 'Miglioramento foto AI non disponibile ora: mantengo gli originali.',
      };
    }
  });
