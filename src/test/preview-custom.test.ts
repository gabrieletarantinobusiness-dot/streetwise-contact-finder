import { describe, expect, it } from "vitest";
import type { Lead } from "@/lib/leads-data";
import { customPreviewSchema, isPreviewPhoto } from "@/lib/preview-custom";
import { previewDesign } from "@/lib/site-engine";
import { decodePreview, encodePreview, previewFromLead } from "@/lib/site-preview";

const lead = (customPreview?: Lead["customPreview"]): Lead => ({
  id: "osm:node:123",
  name: "Officina Moderna",
  category: "Meccanici & Carrozzerie",
  address: "Via Roma 10",
  city: "Palermo",
  lat: 38.1157,
  lng: 13.3615,
  rating: 0,
  reviews: 0,
  phone: "091 123456",
  place: { photos: ["https://example.com/real.jpg"], reviews: [], fetchedAt: "2026-12-05T00:00:00Z" },
  ...(customPreview ? { customPreview } : {}),
});

describe("Studio preview customization", () => {
  it("uses the manually selected layout and accent instead of the automatic design", () => {
    const design = previewDesign({ n: "Officina Moderna", c: "Meccanici & Carrozzerie", t: "Palermo", custom: { design: "productDark", accent: "#12ab78" } });
    expect(design.id).toBe("productDark");
    expect(design.palette["--primary"]).toBe("#12ab78");
    expect(design.palette["--ring"]).toBe("#12ab78");
  });

  it("keeps manual contacts, CTA, booking and gallery in the shared preview data", () => {
    const data = previewFromLead(lead({
      cta: "Prenota il tagliando",
      phone: "+39 333 1234567",
      whatsapp: "3331234567",
      address: "Via Nuova 22",
      calLink: "officina-moderna/tagliando",
      typebotId: "officina-faq",
      photos: ["https://example.com/custom.jpg"],
    }));
    expect(data.p).toBe("+39 333 1234567");
    expect(data.a).toBe("Via Nuova 22");
    expect(data.ph).toEqual(["https://example.com/custom.jpg"]);
    expect(data.custom?.cta).toBe("Prenota il tagliando");
    expect(decodePreview(encodePreview(data))).toEqual(data);
  });

  it("allows deliberately hiding the lead phone and real gallery", () => {
    const data = previewFromLead(lead({ phone: "", photos: [] }));
    expect(data.p).toBeUndefined();
    expect(data.ph).toBeUndefined();
  });

  it("accepts uploaded WebP images but rejects unsafe photo sources", () => {
    expect(isPreviewPhoto("data:image/webp;base64,UklGRiQAAABXRUJQVlA4")).toBe(true);
    expect(isPreviewPhoto("javascript:alert(1)")).toBe(false);
    expect(customPreviewSchema.safeParse({ photos: ["javascript:alert(1)"] }).success).toBe(false);
  });
});
