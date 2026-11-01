import { describe, expect, it } from "vitest";
import { decodePreview, encodePreview, themeFor } from "@/lib/site-preview";

describe("site preview link", () => {
  it("round-trips business data including accents", () => {
    const d = { n: "Pizzeria Già Bella", c: "Ristoranti & Pizzerie", a: "Via Roma 1", t: "Roma", r: 4.5, v: 120, lat: 41.9, lng: 12.5, p: "333 1234567" };
    expect(decodePreview(encodePreview(d))).toEqual(d);
  });
  it("rejects garbage links", () => {
    expect(decodePreview("not-valid")).toBeNull();
  });
  it("picks a food template for restaurants", () => {
    expect(themeFor("Bar")).toBe("food");
    expect(themeFor("Ristoranti & Pizzerie")).toBe("food");
    expect(themeFor("Pizzeria")).toBe("food");
    expect(themeFor("Parrucchieri & Barbieri")).toBe("beauty");
    expect(themeFor("Idraulici")).toBe("craft");
  });
});
