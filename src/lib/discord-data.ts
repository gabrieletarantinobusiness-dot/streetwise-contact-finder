import { z } from 'zod';

export const snowflake = z.string().regex(/^\d{17,20}$/);
export const discordInteractionSchema = z.object({
  id: snowflake, application_id: snowflake, type: z.number().int(), token: z.string().regex(/^[\w.-]{1,500}$/),
  channel_id: snowflake.optional(),
  member: z.object({ user: z.object({ id: snowflake }) }).optional(),
  user: z.object({ id: snowflake }).optional(),
  message: z.object({ id: snowflake }).optional(),
  data: z.object({ custom_id: z.string().max(100).optional(), components: z.array(z.object({
    components: z.array(z.object({ custom_id: z.string(), value: z.string().max(500).optional() })).optional(),
    component: z.object({ custom_id: z.string(), value: z.string().max(500).optional() }).optional(),
  })).max(5).optional() }).optional(),
});
export type DiscordInteraction = z.infer<typeof discordInteractionSchema>;

export function requireDiscordApprover(link: { channel_id: string; approver_id: string } | null, interaction: DiscordInteraction) {
  if (!link || link.channel_id !== interaction.channel_id || link.approver_id !== (interaction.member?.user.id ?? interaction.user?.id)) {
    throw new Error('Solo il proprietario collegato può approvare in questo canale.');
  }
}

export function requireDiscordVersion(expected: string, actual: string) {
  if (expected !== actual) throw new Error('Questa email è cambiata nel CRM. Aggiorna le bozze su Discord prima di approvare.');
}

export function privateDiscordChannel(channel: { guild_id?: string; type: number; permission_overwrites?: { id: string; type: number; deny?: string }[] }) {
  return channel.type === 0 && !!channel.guild_id && !!channel.permission_overwrites?.some((p) =>
    p.type === 0 && p.id === channel.guild_id && (BigInt(p.deny ?? '0') & 1024n) !== 0n);
}
/** The bot may only be pointed at a server that belongs to the bot's own owner, never at someone else's. */
export function requireOwnDiscordServer(serverOwnerId: string | undefined, botOwnerId: string | undefined) {
  if (!serverOwnerId || !botOwnerId || serverOwnerId !== botOwnerId) throw new Error('Puoi collegare solo un canale di un server Discord di cui sei proprietario.');
}
