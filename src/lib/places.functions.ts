import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { searchSchema } from './places-data';

export const searchPlaces = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => searchSchema.parse(input))
  .handler(async ({ data }) => {
    const { searchOsm } = await import('./osm.server');
    return searchOsm(data);
  });

export const provinceTowns = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ province: z.string().trim().min(2).max(60) }).parse(input))
  .handler(async ({ data }) => {
    const { listProvinceTowns } = await import('./osm.server');
    return listProvinceTowns(data.province);
  });
