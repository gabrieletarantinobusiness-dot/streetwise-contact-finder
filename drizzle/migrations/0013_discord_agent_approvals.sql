ALTER TABLE public.ai_approvals
  ADD COLUMN discord_channel_id text,
  ADD COLUMN discord_message_id text,
  ADD COLUMN discord_draft_hash text;
