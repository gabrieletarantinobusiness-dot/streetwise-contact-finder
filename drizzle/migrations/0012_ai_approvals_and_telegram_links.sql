CREATE TABLE public.ai_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  lead_id text NOT NULL,
  action_type text NOT NULL DEFAULT 'first_email' CHECK (action_type IN ('first_email')),
  lead_name text NOT NULL,
  recipient text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  preview_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'rejected')),
  error text,
  telegram_message_id bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE UNIQUE INDEX ai_approvals_one_first_email_idx ON public.ai_approvals (user_id, lead_id) WHERE action_type = 'first_email';
CREATE INDEX ai_approvals_user_status_idx ON public.ai_approvals (user_id, status, created_at DESC);
REVOKE ALL ON public.ai_approvals FROM anon, authenticated;
GRANT SELECT ON public.ai_approvals TO authenticated;
GRANT ALL ON public.ai_approvals TO service_role;
ALTER TABLE public.ai_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own approvals" ON public.ai_approvals FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

-- Server-only: no policies on purpose, the browser never reads or writes this table.
CREATE TABLE public.telegram_links (
  user_id uuid PRIMARY KEY,
  chat_id bigint UNIQUE,
  link_code text UNIQUE,
  code_expires_at timestamptz,
  rewrite_approval_id uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.telegram_links FROM anon, authenticated;
GRANT ALL ON public.telegram_links TO service_role;
ALTER TABLE public.telegram_links ENABLE ROW LEVEL SECURITY;