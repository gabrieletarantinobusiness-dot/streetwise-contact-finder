REVOKE EXECUTE ON FUNCTION public.register_preview_view(text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_preview_view(text,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.register_preview_view(_id text, _visit_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inserted integer;
BEGIN
  IF (select auth.role()) IS DISTINCT FROM 'service_role' THEN RETURN false; END IF;
  IF _id !~ '^[a-z0-9]{4,16}$' OR _visit_id IS NULL THEN RETURN false; END IF;
  PERFORM 1 FROM public.preview_links WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.preview_visits(preview_link_id,visit_id) VALUES (_id,_visit_id) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  IF inserted = 0 THEN RETURN false; END IF;
  UPDATE public.preview_links SET views_count = views_count + 1, first_viewed_at = coalesce(first_viewed_at,now()), last_viewed_at = now() WHERE id = _id;
  RETURN true;
END;
$$;