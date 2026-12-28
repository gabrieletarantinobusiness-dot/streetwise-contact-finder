import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { CATEGORIES, type Category } from './leads-data';

export const checkDirectoryWebsite = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ listingUrl: z.string().regex(/^https:\/\/www\.paginegialle\.it\/[a-z0-9-]+$/i) }).parse(input))
  .handler(async ({ data }) => {
    const { readPgDetails } = await import('./pg-details.server');
    return readPgDetails(data.listingUrl);
  });

export const searchDirectory = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    query: z.string().trim().min(2).max(100),
    categories: z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(CATEGORIES.length),
    maxPages: z.number().int().min(1).max(4).optional(),
  }).parse(input))
  .handler(async ({ data }) => {
    const { searchPg } = await import('./pg.server');
    return searchPg(data);
  });
