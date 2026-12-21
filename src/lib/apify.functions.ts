import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { CATEGORIES, type Category } from './leads-data';

const categories = z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(CATEGORIES.length);
const query = z.string().trim().min(2).max(100);
const runId = z.string().regex(/^[a-zA-Z0-9]+$/).max(80);

import { requireOwnApifyRun } from './apify-cache';

const DAY = 86400000;

export const startApifyLeadSearch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ query, categories }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { startApifySearch, apifyRunKey } = await import('./apify.server');
    const cacheKey = apifyRunKey(data.query, data.categories);
    // Reuse only the caller's own recent run for the same search, so no credit is spent twice.
    const { data: previous, error } = await supabase.from('apify_runs').select('run_id, dataset_id')
      .eq('user_id', userId).eq('cache_key', cacheKey).gte('created_at', new Date(Date.now() - DAY).toISOString())
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error('Impossibile leggere le tue ricerche Apify.');
    if (previous) return { runId: previous.run_id, datasetId: previous.dataset_id };
    const started = await startApifySearch(data);
    // Ownership is written by the server only: clients cannot claim a run they did not start.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error: saveError } = await supabaseAdmin.from('apify_runs').insert({ user_id: userId, run_id: started.runId, dataset_id: started.datasetId, cache_key: cacheKey });
    if (saveError) { console.error('apify run save', saveError); throw new Error('Impossibile salvare la ricerca Apify.'); }
    return started;
  });

export const pollApifyLeadSearch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ runId, datasetId: runId.optional(), query, categories }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: own, error } = await supabase.from('apify_runs').select('run_id, dataset_id').eq('user_id', userId).eq('run_id', data.runId).maybeSingle();
    const run = requireOwnApifyRun(error ? null : own);
    const { pollApifySearch } = await import('./apify.server');
    return pollApifySearch({ userId, runId: run.run_id, datasetId: run.dataset_id, query: data.query, categories: data.categories });
  });
