CREATE TABLE public.outreach_email_access (user_id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.outreach_email_access TO authenticated;
GRANT ALL ON public.outreach_email_access TO service_role;
ALTER TABLE public.outreach_email_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own email access" ON public.outreach_email_access FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
INSERT INTO public.outreach_email_access (user_id) VALUES ('1288a11d-a5a5-4563-a0c7-b3ddf3a2809b');