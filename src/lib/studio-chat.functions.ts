import { createServerFn } from "@tanstack/react-start";
import { GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiContentSchema } from "@/lib/ai-content";
import { customPreviewSchema } from "@/lib/preview-custom";
import { MAX_CHAT_ATTACHMENTS, studioAttachmentSchema, studioPhotoModes } from "@/lib/studio-chat";

const inputSchema = z.object({
  instruction: z.string().trim().min(2).max(1200),
  business: z.object({
    name: z.string().trim().min(1).max(200),
    category: z.string().trim().min(1).max(100),
    city: z.string().trim().min(1).max(200),
  }).strict(),
  content: aiContentSchema,
  custom: customPreviewSchema.omit({ photos: true }),
  photoMode: z.enum(studioPhotoModes),
  attachments: z.array(studioAttachmentSchema).max(MAX_CHAT_ATTACHMENTS).default([]),
}).strict();

export const editStudioPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    try {
      const { editPreviewWithChat } = await import("./studio-chat.server");
      return { edit: await editPreviewWithChat(data), error: null };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Studio chat gateway failure", {
          code: error.code,
          httpStatus: error.httpStatus,
          outcome: error.outcome,
          ids: error.ids,
        });
      } else {
        console.error("Studio chat failed", error);
      }
      return { edit: null, error: "Non sono riuscito ad applicare la modifica. Il testo è ancora qui: riprova tra poco." };
    }
  });
