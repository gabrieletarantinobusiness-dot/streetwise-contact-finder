-- Sent-email history is written only by the server, one first email per lead.
DROP POLICY IF EXISTS "own insert" ON public.email_sends;
REVOKE INSERT, UPDATE, DELETE ON public.email_sends FROM anon, authenticated;
CREATE UNIQUE INDEX IF NOT EXISTS email_sends_user_lead_key ON public.email_sends (user_id, lead_id);

-- Daily contact-search counter kept on the server.
CREATE TABLE public.email_lookup_usage (
  user_id uuid NOT NULL,
  day date NOT NULL,
  used integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
REVOKE ALL ON public.email_lookup_usage FROM anon, authenticated;
GRANT SELECT ON public.email_lookup_usage TO authenticated;
GRANT ALL ON public.email_lookup_usage TO service_role;
ALTER TABLE public.email_lookup_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own lookup usage" ON public.email_lookup_usage
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE FUNCTION public.claim_email_lookup(_user_id uuid, _limit integer)
RETURNS boolean
LANGUAGE sql
SET search_path = public
AS $$
  WITH claimed AS (
    INSERT INTO public.email_lookup_usage AS u (user_id, day, used)
    VALUES (_user_id, (now() AT TIME ZONE 'utc')::date, 1)
    ON CONFLICT (user_id, day) DO UPDATE SET used = u.used + 1 WHERE u.used < _limit
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM claimed) AND _limit > 0;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_email_lookup(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_email_lookup(uuid, integer) TO service_role;