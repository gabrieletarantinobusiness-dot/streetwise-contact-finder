import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { searchSchema } from './places-data';

export const searchPlaces = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => searchSchema.parse(input))
  .handler(async ({ data }) => {
    const { searchOsm } = await import('./osm.server');
    return searchOsm(data);
  });
