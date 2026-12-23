import { createFileRoute } from '@tanstack/react-router';
import { createHash, timingSafeEqual } from 'crypto';

// Telegram calls this without a user session. The only proof of origin is the secret header set
// when the webhook was registered; after that, only the chat linked to an account can act.
function safeEqual(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export const Route = createFileRoute('/api/public/telegram/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env['TELEGRAM_API_KEY'];
        if (!key) return new Response('Not configured', { status: 503 });
        const expected = createHash('sha256').update(`telegram-webhook:${key}`).digest('base64url');
        if (!safeEqual(request.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '', expected)) return new Response('Unauthorized', { status: 401 });
        const update: unknown = await request.json().catch(() => null);
        if (!update || typeof update !== 'object') return Response.json({ ok: true, ignored: true });
        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
          const { handleTelegramUpdate } = await import('@/lib/agent.server');
          await handleTelegramUpdate(supabaseAdmin, update);
        } catch (e) {
          // Always 200: a retry would repeat the same button press.
          console.error('telegram webhook', e);
        }
        return Response.json({ ok: true });
      },
    },
  },
});
