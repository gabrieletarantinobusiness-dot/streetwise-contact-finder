import { z } from "zod";

export const PREVIEW_DESIGN_IDS = ["immersive", "split", "editorial", "product", "productDark", "poster"] as const;
export type PreviewDesignId = (typeof PREVIEW_DESIGN_IDS)[number];

const photoSource = z.string().max(450_000).refine(
  (value) => /^https:\/\//i.test(value) || /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value),
  "Usa un indirizzo HTTPS o un’immagine JPEG, PNG o WebP.",
);
const optionalCalLink = z.string().max(200).refine(
  (value) => value === "" || /^(?:https:\/\/cal\.com\/)?[a-z0-9][a-z0-9/_-]*$/i.test(value),
  "Inserisci solo il percorso pubblico Cal.com.",
);

/** Manual, per-business presentation overrides. AI/manual texts stay in Lead.aiContent. */
export const customPreviewSchema = z.object({
  design: z.enum(PREVIEW_DESIGN_IDS).optional(),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  cta: z.string().max(60).optional(),
  phone: z.string().max(40).optional(),
  whatsapp: z.string().max(40).optional(),
  address: z.string().max(240).optional(),
  calLink: optionalCalLink.optional(),
  typebotId: z.string().max(100).regex(/^[a-z0-9-]*$/i).optional(),
  // Undefined follows the lead photos; an empty array deliberately uses sector photos.
  photos: z.array(photoSource).max(6).optional(),
}).strict();

export type PreviewCustomization = z.infer<typeof customPreviewSchema>;

export function parseCustomization(value: unknown): PreviewCustomization | undefined {
  const parsed = customPreviewSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function isPreviewPhoto(value: string): boolean {
  return photoSource.safeParse(value).success;
}

/** Resize and compress an uploaded photo before it is cached on the CRM lead. */
export async function fileToPreviewPhoto(file: File): Promise<string> {
  if (!/^image\/(?:jpeg|png|webp)$/.test(file.type)) throw new Error("Usa un’immagine JPEG, PNG o WebP.");
  if (file.size > 8 * 1024 * 1024) throw new Error("La foto supera 8 MB: scegli un file più leggero.");
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Non riesco a leggere questa immagine."));
      element.src = url;
    });
    const scale = Math.min(1, 1100 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Il browser non riesce a preparare la foto.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let result = canvas.toDataURL("image/webp", 0.72);
    if (result.length > 430_000) result = canvas.toDataURL("image/webp", 0.5);
    if (!isPreviewPhoto(result)) throw new Error("La foto resta troppo grande dopo la compressione.");
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
