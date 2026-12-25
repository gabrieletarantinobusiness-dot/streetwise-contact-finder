CREATE TABLE public.discord_links (
  user_id uuid PRIMARY KEY,
  channel_id text NOT NULL UNIQUE,
  approver_id text NOT NULL,
  channel_name text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.discord_links FROM anon, authenticated;
GRANT SELECT ON public.discord_links TO authenticated;
GRANT ALL ON public.discord_links TO service_role;
ALTER TABLE public.discord_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own Discord link" ON public.discord_links FOR SELECT TO authenticated USING (auth.uid() = user_id);

ALTER TABLE public.ai_approvals
  ADD COLUMN discord_channel_id text,
  ADD COLUMN discord_message_id text,
  ADD COLUMN discord_draft_hash text;
