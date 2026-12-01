import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Only OpenStreetMap IDs are accepted; legacy Google leads never incur a new lookup. */
export const fetchPlaceDetails = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ placeId: z.string().regex(/^osm:(node|way|relation):\d+$/) }).parse(input))
  .handler(async ({ data }) => {
    const { getOsmDetails } = await import('./osm.server');
    return getOsmDetails(data.placeId);
  });