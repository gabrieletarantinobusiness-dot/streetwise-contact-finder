ALTER TABLE public.preview_links ADD COLUMN access_token text NOT NULL DEFAULT encode(extensions.gen_random_bytes(16), 'hex');
CREATE UNIQUE INDEX preview_links_access_token_key ON public.preview_links(access_token);
GRANT INSERT(access_token) ON public.preview_links TO authenticated;
CREATE OR REPLACE FUNCTION public.get_preview_link(_id text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT data FROM public.preview_links WHERE access_token = _id AND _id ~ '^[a-f0-9]{32}$' $$;
COMMENT ON COLUMN public.preview_links.id IS 'Internal row key only, not a public access capability; public links use access_token.';