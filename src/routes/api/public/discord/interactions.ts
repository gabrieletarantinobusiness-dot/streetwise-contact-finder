import { createFileRoute } from "@tanstack/react-router";
import { verifyDiscordRequestSignature } from "@/lib/discord-signature";

export const Route = createFileRoute("/api/public/discord/interactions")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["DISCORD_PUBLIC_KEY"];
        if (!key) return new Response("Not configured", { status: 503 });
        const rawBody = await request.text();
        if (
          !verifyDiscordRequestSignature(
            key,
            request.headers.get("X-Signature-Timestamp") ?? "",
            rawBody,
            request.headers.get("X-Signature-Ed25519") ?? "",
          )
        )
          return new Response("Unauthorized", { status: 401 });

        let interaction: unknown;
        try {
          interaction = JSON.parse(rawBody);
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        if (!interaction || typeof interaction !== "object")
          return new Response("Bad request", { status: 400 });
        const typed = interaction as { type?: number };
        if (typed.type === 1) return Response.json({ type: 1 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { handleDiscordInteraction } = await import("@/lib/agent.server");
          const result = await handleDiscordInteraction(supabaseAdmin, interaction);
          if ("inline" in result) return Response.json(result.inline);
          return Response.json({ ok: true });
        } catch (e) {
          console.error("Discord interaction", e);
          return new Response("Interaction failed", { status: 500 });
        }
      },
    },
  },
});
