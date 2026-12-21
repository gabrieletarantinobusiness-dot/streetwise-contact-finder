CREATE TABLE public.apify_runs (user_id uuid NOT NULL, run_id text NOT NULL, dataset_id text NOT NULL, cache_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, run_id));
CREATE INDEX apify_runs_user_key_idx ON public.apify_runs (user_id, cache_key, created_at DESC);
REVOKE ALL ON public.apify_runs FROM anon, authenticated;
GRANT SELECT ON public.apify_runs TO authenticated;
GRANT ALL ON public.apify_runs TO service_role;
ALTER TABLE public.apify_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own Apify runs" ON public.apify_runs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);