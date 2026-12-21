REVOKE ALL ON public.outreach_email_access FROM anon, authenticated;
GRANT SELECT ON public.outreach_email_access TO authenticated;