import { z } from "zod";
import { AI_CONTENT_JSON_SCHEMA, aiContentSchema, type AiContent } from "@/lib/ai-content";
import { customPreviewSchema, PREVIEW_DESIGN_IDS, type PreviewCustomization } from "@/lib/preview-custom";

export const studioPhotoModes = ["keep", "lead", "sector"] as const;
export type StudioPhotoMode = (typeof studioPhotoModes)[number];

const nullableDesign = z.enum(PREVIEW_DESIGN_IDS).nullable();
const nullableAccent = z.string().regex(/^#[0-9a-f]{6}$/i).nullable();
const nullableCalLink = z.string().max(200).refine(
  (value) => value === "" || /^(?:https:\/\/cal\.com\/)?[a-z0-9][a-z0-9/_-]*$/i.test(value),
  "Percorso Cal.com non valido.",
).nullable();

/** Raw structured model result: null means no manual override for that field. */
export const studioEditResultSchema = z.object({
  content: aiContentSchema,
  custom: z.object({
    design: nullableDesign,
    accent: nullableAccent,
    cta: z.string().max(60).nullable(),
    phone: z.string().max(40).nullable(),
    whatsapp: z.string().max(40).nullable(),
    address: z.string().max(240).nullable(),
    calLink: nullableCalLink,
    typebotId: z.string().max(100).regex(/^[a-z0-9-]*$/i).nullable(),
  }).strict(),
  photoMode: z.enum(studioPhotoModes),
  summary: z.string().trim().min(1).max(240),
}).strict();

export type StudioEdit = {
  content: AiContent;
  custom: PreviewCustomization;
  photoMode: StudioPhotoMode;
  summary: string;
};

export function parseStudioEdit(value: unknown): StudioEdit {
  const parsed = studioEditResultSchema.parse(value);
  const values = Object.fromEntries(Object.entries(parsed.custom).filter(([, item]) => item !== null));
  return {
    content: parsed.content,
    custom: customPreviewSchema.parse(values),
    photoMode: parsed.photoMode,
    summary: parsed.summary,
  };
}

/** Apply a chat result without sending or replacing uploaded photo data. */
export function applyStudioCustomization(current: PreviewCustomization, edit: StudioEdit): PreviewCustomization {
  if (edit.photoMode === "lead") return { ...edit.custom };
  if (edit.photoMode === "sector") return { ...edit.custom, photos: [] };
  return {
    ...edit.custom,
    ...(current.photos === undefined ? {} : { photos: current.photos }),
  };
}

const nullableString = { type: ["string", "null"] } as const;
const customJsonSchema = {
  type: "object",
  properties: {
    design: { anyOf: [{ type: "string", enum: [...PREVIEW_DESIGN_IDS] }, { type: "null" }] },
    accent: nullableString,
    cta: nullableString,
    phone: nullableString,
    whatsapp: nullableString,
    address: nullableString,
    calLink: nullableString,
    typebotId: nullableString,
  },
  required: ["design", "accent", "cta", "phone", "whatsapp", "address", "calLink", "typebotId"],
  additionalProperties: false,
} as const;

export const STUDIO_EDIT_JSON_SCHEMA = {
  type: "object",
  properties: {
    content: AI_CONTENT_JSON_SCHEMA,
    custom: customJsonSchema,
    photoMode: { type: "string", enum: [...studioPhotoModes] },
    summary: { type: "string" },
  },
  required: ["content", "custom", "photoMode", "summary"],
  additionalProperties: false,
} as const;
