import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Free sources only (OSM, PagineGialle, public Facebook/Instagram pages); never Firecrawl. */
export const findLeadEmailsFree = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({
    osmId: z.string().regex(/^osm:(node|way|relation):\d+$/).optional(),
    listingUrl: z.string().url().max(300).optional(),
    facebook: z.string().max(300).optional(),
    instagram: z.string().max(300).optional(),
  }).parse(input))
  .handler(async ({ data }) => {
    const { findFreeEmails } = await import('./free-emails.server');
    return findFreeEmails(data);
  });
