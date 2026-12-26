import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiContentSchema } from "@/lib/ai-content";
import { z } from "zod";

const storedLeadSchema = z.object({
  id: z.string().min(1).max(300),
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  city: z.string().trim().min(1).max(200),
  address: z.string().max(300).default(""),
  rating: z.number().finite().min(0).max(5).optional(),
  reviews: z.number().int().nonnegative().max(1_000_000).optional(),
  place: z.object({
    summary: z.string().max(1000).optional(),
    hours: z.array(z.string().max(200)).max(14).optional(),
  }).optional(),
});

export const reviewPreviewCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    leadId: z.string().trim().min(1).max(300),
    content: aiContentSchema,
  }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("crm_leads")
      .select("data")
      .eq("user_id", context.userId)
      .eq("lead_id", data.leadId)
      .maybeSingle();
    if (error || !row) throw new Error("Lead non trovato nel tuo CRM.");

    const parsedLead = storedLeadSchema.safeParse(row.data);
    if (!parsedLead.success || parsedLead.data.id !== data.leadId) {
      throw new Error("I dati del lead non sono validi per il controllo.");
    }

    try {
      const { reviewAndFixContent } = await import("./ai-content.server");
      const lead = parsedLead.data;
      const result = await reviewAndFixContent({
        business: { name: lead.name, category: lead.category, city: lead.city, address: lead.address },
        facts: {
          ...(lead.place?.summary ? { description: lead.place.summary } : {}),
          ...(lead.place?.hours ? { hours: lead.place.hours } : {}),
          ...(lead.rating !== undefined ? { rating: lead.rating } : {}),
          ...(lead.reviews !== undefined ? { reviews: lead.reviews } : {}),
        },
        content: data.content,
      });
      return { ...result, error: null };
    } catch (error) {
      console.error("AI preview review failed", error);
      return {
        content: null,
        summary: null,
        error: "Controllo non riuscito: nessuna modifica è stata applicata. Riprova tra poco.",
      };
    }
  });
