CREATE TABLE public.email_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  lead_id text NOT NULL,
  recipient text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.email_sends TO authenticated;
GRANT ALL ON public.email_sends TO service_role;
ALTER TABLE public.email_sends ENABLE ROW LEVEL SECURITY;
CREATE INDEX email_sends_user_day_idx ON public.email_sends (user_id, sent_at);
CREATE POLICY "own select" ON public.email_sends FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own insert" ON public.email_sends FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);