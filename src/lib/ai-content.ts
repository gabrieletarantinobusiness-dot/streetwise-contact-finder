// Shape and validation of AI-written preview content (client-safe).
import { z } from 'zod';

const item = z.object({ name: z.string().min(1).max(100), desc: z.string().max(240), price: z.string().max(40) });
export const aiContentSchema = z.object({
  tagline: z.string().min(1).max(200),
  story: z.string().min(1).max(1000),
  services: z.array(z.string().min(1).max(60)).min(3).max(3),
  menuTitle: z.string().min(1).max(60),
  menu: z.array(z.object({ title: z.string().min(1).max(60), items: z.array(item).min(1).max(5) })).min(2).max(4),
  timeline: z.array(z.object({ title: z.string().min(1).max(50), text: z.string().min(1).max(220) })).length(3),
  faq: z.array(z.object({ q: z.string().min(1).max(120), a: z.string().min(1).max(300) })).min(3).max(4),
  // Optional so content cached before these fields existed stays valid.
  headline: z.string().min(1).max(80).optional(),
  subheadline: z.string().min(1).max(220).optional(),
  steps: z.array(z.object({ title: z.string().min(1).max(50), text: z.string().min(1).max(200) })).length(3).optional(),
});
export type AiContent = z.infer<typeof aiContentSchema>;

export const reviewedAiContentSchema = z.object({
  content: aiContentSchema,
  summary: z.string().min(1).max(300),
});
export type ReviewedAiContent = z.infer<typeof reviewedAiContentSchema>;

const str = { type: 'string' } as const;
const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const AI_CONTENT_JSON_SCHEMA = obj({
  tagline: str, story: str, services: { type: 'array', items: str }, menuTitle: str,
  menu: { type: 'array', items: obj({ title: str, items: { type: 'array', items: obj({ name: str, desc: str, price: str }) } }) },
  timeline: { type: 'array', items: obj({ title: str, text: str }) },
  faq: { type: 'array', items: obj({ q: str, a: str }) },
  headline: str, subheadline: str,
  steps: { type: 'array', items: obj({ title: str, text: str }) },
});
export const REVIEWED_AI_CONTENT_JSON_SCHEMA = obj({
  content: AI_CONTENT_JSON_SCHEMA,
  summary: { type: 'string', maxLength: 300 },
});
