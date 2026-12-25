import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/discord/interactions')({
  server: { handlers: { POST: async ({ request }) => {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { discordWebhook } = await import('@/lib/discord.server');
      return await discordWebhook(supabaseAdmin, request);
    } catch (e) {
      console.error('Discord interactions unavailable', e instanceof Error ? e.message : 'error');
      return new Response('Temporarily unavailable', { status: 503 });
    }
  } } },
});
