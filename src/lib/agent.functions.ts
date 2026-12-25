import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Every write goes through the admin client only after the session check, always scoped to the
// caller's own id: the browser can read its approvals but never create, edit or send them directly.
const id = z.string().uuid();
const admin = async () => (await import('@/integrations/supabase/client.server')).supabaseAdmin;

export const prepareAgentEmails = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { prepareDrafts } = await import('./agent.server');
    return prepareDrafts(await admin(), context.userId);
  });

export const prepareAgentEmailsFor = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ leadIds: z.array(z.string().trim().min(1).max(200)).min(1).max(20) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { prepareDrafts } = await import('./agent.server');
    return prepareDrafts(await admin(), context.userId, data.leadIds);
  });

export const decideAgentEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    id,
    decision: z.enum(['send', 'reject']),
    provider: z.enum(['brevo', 'gmail']).default('brevo'),
    subject: z.string().trim().min(3).max(150).optional(),
    body: z.string().trim().min(80).max(6000).optional(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { editDraft, rejectDraft, sendApproved } = await import('./agent.server');
    const db = await admin();
    if (data.decision === 'reject') { await rejectDraft(db, context.userId, data.id); return { ok: true as const, leadId: null }; }
    // Hand edits made in the card are saved first, so what is sent is exactly what was approved.
    if (data.subject && data.body) await editDraft(db, context.userId, data.id, data.subject, data.body);
    const row = await sendApproved(db, context.userId, data.id, data.provider);
    return { ok: true as const, leadId: row.lead_id };
  });

export const rewriteAgentEmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id, instruction: z.string().trim().min(3).max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    const { rewriteDraft } = await import('./agent.server');
    const row = await rewriteDraft(await admin(), context.userId, data.id, data.instruction);
    return { subject: row.subject, body: row.body };
  });

export const getAgentStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { agentStatus } = await import('./agent.server');
    return agentStatus(await admin(), context.userId);
  });

export const linkTelegram = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { startTelegramLink } = await import('./agent.server');
    return startTelegramLink(await admin(), context.userId);
  });

export const getDiscordStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { discordStatus } = await import('./discord.server');
    return discordStatus(await admin(), context.userId);
  });

export const linkDiscord = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ channelId: z.string().regex(/^\d{17,20}$/) }).parse(input))
  .handler(async ({ context, data }) => {
    const { configureDiscord } = await import('./discord.server');
    return configureDiscord(await admin(), context.userId, data.channelId);
  });

export const updateDiscordDrafts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { syncDiscordDrafts } = await import('./discord.server');
    return syncDiscordDrafts(await admin(), context.userId);
  });
