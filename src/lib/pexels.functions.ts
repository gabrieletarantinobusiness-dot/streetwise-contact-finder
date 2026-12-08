import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { pexelsQuery } from "./pexels";

/** Free Pexels photos + background video for a business sector; called only from an explicit preview click. */
export const fetchStockMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ category: z.string().trim().min(2).max(100) }).parse(input))
  .handler(async ({ data }) => {
    const key = process.env["PEXELS_API_KEY"];
    if (!key) return { media: null, error: null };
    const { stockFor } = await import("./pexels.server");
    try { return { media: await stockFor(pexelsQuery(data.category), key), error: null }; }
    catch (e) { console.error("Pexels failed", e); return { media: null, error: "Foto Pexels non disponibili ora: uso le foto standard." }; }
  });
