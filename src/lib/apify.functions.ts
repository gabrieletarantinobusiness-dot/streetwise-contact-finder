import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { CATEGORIES, type Category } from './leads-data';

const categories = z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(8);
const query = z.string().trim().min(2).max(100);
const runId = z.string().regex(/^[a-zA-Z0-9]+$/).max(80);

export const startApifyLeadSearch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ query, categories }).parse(input))
  .handler(async ({ data }) => {
    const { startApifySearch } = await import('./apify.server');
    return startApifySearch(data);
  });

export const pollApifyLeadSearch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ runId, datasetId: runId, query, categories }).parse(input))
  .handler(async ({ data }) => {
    const { pollApifySearch } = await import('./apify.server');
    return pollApifySearch(data);
  });
