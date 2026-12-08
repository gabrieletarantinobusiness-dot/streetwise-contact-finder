import { describe, expect, it } from "vitest";
import { pexelsQuery } from "@/lib/pexels";
import { previewFromLead } from "@/lib/site-preview";

describe("pexels", () => {
  it("maps Italian sectors to English searches", () => {
    expect(pexelsQuery("Pizzeria")).toBe("pizza oven");
    expect(pexelsQuery("Parrucchiere")).toBe("hair salon");
  });
  it("embeds stock media in the preview only when present", () => {
    const base = { id: "x", name: "Da Mario", category: "Pizzeria", address: "", city: "Roma", rating: 0, reviews: 0, lat: 0, lng: 0 } as never;
    expect(previewFromLead(base).sx).toBeUndefined();
    const sx = { q: "pizza oven", photos: [{ src: "https://images.pexels.com/a.jpg", by: "Ana", url: "https://www.pexels.com/photo/1" }] };
    expect(previewFromLead({ ...(base as object), stock: sx } as never).sx).toEqual(sx);
  });
});
