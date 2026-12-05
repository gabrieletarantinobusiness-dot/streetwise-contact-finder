CREATE TABLE public.preview_links (
  id text PRIMARY KEY,
  user_id uuid NOT NULL,
  lead_id text NOT NULL,
  data text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, lead_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.preview_links TO authenticated;
GRANT ALL ON public.preview_links TO service_role;
ALTER TABLE public.preview_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.preview_links FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own insert" ON public.preview_links FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own update" ON public.preview_links FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own delete" ON public.preview_links FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE OR REPLACE FUNCTION public.get_preview_link(_id text) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT data FROM public.preview_links WHERE id = _id $$;
REVOKE EXECUTE ON FUNCTION public.get_preview_link(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_preview_link(text) TO anon, authenticated, service_role;