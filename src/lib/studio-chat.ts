import { z } from "zod";
import { AI_CONTENT_JSON_SCHEMA, aiContentSchema, type AiContent } from "@/lib/ai-content";
import { customPreviewSchema, PREVIEW_DESIGN_IDS, type PreviewCustomization } from "@/lib/preview-custom";

export const studioPhotoModes = ["keep", "lead", "sector"] as const;
export type StudioPhotoMode = (typeof studioPhotoModes)[number];

/** What the chat does with photos attached to a message: reference only, opening image, or gallery. */
export const studioAttachmentModes = ["none", "first", "gallery"] as const;
export type StudioAttachmentMode = (typeof studioAttachmentModes)[number];
export const MAX_CHAT_ATTACHMENTS = 4;
export const MAX_PREVIEW_PHOTOS = 6;

/** Attachments are always compressed in the browser first, so only inline images are accepted. */
export const studioAttachmentSchema = z.string().max(450_000).regex(
  /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i,
  "Usa un’immagine JPEG, PNG o WebP.",
);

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
  attachments: z.enum(studioAttachmentModes),
  summary: z.string().trim().min(1).max(240),
}).strict();

export type StudioEdit = {
  content: AiContent;
  custom: PreviewCustomization;
  photoMode: StudioPhotoMode;
  attachments: StudioAttachmentMode;
  summary: string;
};

export function parseStudioEdit(value: unknown): StudioEdit {
  const parsed = studioEditResultSchema.parse(value);
  const values = Object.fromEntries(Object.entries(parsed.custom).filter(([, item]) => item !== null));
  return {
    content: parsed.content,
    custom: customPreviewSchema.parse(values),
    photoMode: parsed.photoMode,
    attachments: parsed.attachments,
    summary: parsed.summary,
  };
}

/** Place attached photos in the gallery: "first" opens the page with them, "gallery" fills the free slots. */
export function placeAttachments(
  base: readonly string[],
  attachments: readonly string[],
  mode: StudioAttachmentMode,
): { photos: string[]; added: number } {
  const fresh = attachments.filter((photo, index) => !base.includes(photo) && attachments.indexOf(photo) === index);
  if (mode === "none" || fresh.length === 0) return { photos: [...base], added: 0 };
  if (mode === "first") {
    const added = fresh.slice(0, MAX_PREVIEW_PHOTOS);
    return { photos: [...added, ...base].slice(0, MAX_PREVIEW_PHOTOS), added: added.length };
  }
  const added = fresh.slice(0, Math.max(0, MAX_PREVIEW_PHOTOS - base.length));
  return { photos: [...base, ...added], added: added.length };
}

/** Apply a chat result without sending or replacing uploaded photo data. */
export function applyStudioCustomization(
  current: PreviewCustomization,
  edit: StudioEdit,
  attachments: readonly string[] = [],
  leadPhotos: readonly string[] = [],
): PreviewCustomization {
  const untouched: PreviewCustomization =
    edit.photoMode === "lead" ? { ...edit.custom }
    : edit.photoMode === "sector" ? { ...edit.custom, photos: [] }
    : { ...edit.custom, ...(current.photos === undefined ? {} : { photos: current.photos }) };
  const placed = placeAttachments(untouched.photos ?? leadPhotos, attachments, edit.attachments);
  return placed.added === 0 ? untouched : { ...untouched, photos: placed.photos };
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
    attachments: { type: "string", enum: [...studioAttachmentModes] },
    summary: { type: "string" },
  },
  required: ["content", "custom", "photoMode", "attachments", "summary"],
  additionalProperties: false,
} as const;
