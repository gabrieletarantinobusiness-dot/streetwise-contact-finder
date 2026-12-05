ALTER TABLE public.preview_links ADD COLUMN views_count integer NOT NULL DEFAULT 0, ADD COLUMN first_viewed_at timestamptz, ADD COLUMN last_viewed_at timestamptz;
REVOKE INSERT, UPDATE ON public.preview_links FROM authenticated;
GRANT INSERT (id,user_id,lead_id,data,updated_at), UPDATE (id,user_id,lead_id,data,updated_at) ON public.preview_links TO authenticated;
CREATE TABLE public.preview_visits (preview_link_id text NOT NULL REFERENCES public.preview_links(id) ON DELETE CASCADE, visit_id uuid NOT NULL, viewed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (preview_link_id,visit_id));
GRANT SELECT ON public.preview_visits TO authenticated;
GRANT ALL ON public.preview_visits TO service_role;
ALTER TABLE public.preview_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read preview visits" ON public.preview_visits FOR SELECT TO authenticated USING (preview_link_id IN (SELECT id FROM public.preview_links WHERE user_id = (select auth.uid())));
CREATE OR REPLACE FUNCTION public.register_preview_view(_id text,_visit_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inserted integer;
BEGIN
  IF _id !~ '^[a-z0-9]{4,16}$' OR _visit_id IS NULL THEN RETURN false; END IF;
  PERFORM 1 FROM public.preview_links WHERE id = _id AND user_id IS DISTINCT FROM (select auth.uid()) FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.preview_visits(preview_link_id,visit_id) VALUES (_id,_visit_id) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  IF inserted = 0 THEN RETURN false; END IF;
  UPDATE public.preview_links SET views_count = views_count + 1, first_viewed_at = coalesce(first_viewed_at,now()), last_viewed_at = now() WHERE id = _id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.register_preview_view(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_preview_view(text,uuid) TO anon,authenticated,service_role;