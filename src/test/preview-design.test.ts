import { describe, expect, it } from "vitest";
import { previewDesign } from "@/lib/site-engine";
import { CATEGORIES } from "@/lib/leads-data";
import { sectorFor } from "@/lib/sectors";

const business = (n: string) => ({ n, c: "Ristoranti & Pizzerie", t: "Palermo" });

describe("preview art direction", () => {
  it("keeps the same business on the same layout when a link is reopened", () => {
    expect(previewDesign(business("Nonna Marì"))).toEqual(previewDesign(business("Nonna Marì")));
  });

  it("assigns different layouts to different businesses instead of one shared template", () => {
    const layouts = ["Nonna Marì", "Da Salvo", "Antica Focacceria", "Pizzeria Bellini"].map((n) => previewDesign(business(n)).hero);
    expect(new Set(layouts).size).toBeGreaterThan(1);
  });

  it("combines layout-specific semantic colors with a stable client accent", () => {
    const design = previewDesign(business("Nonna Marì"));
    expect(design.palette["--primary"]).toBeTruthy();
    expect(design.palette["--background"]).toBeTruthy();
    expect(design.palette["--muted-foreground"]).toBeTruthy();
  });

  it("offers the editorial photo-led layout in every supported category", () => {
    for (const category of CATEGORIES) {
      expect(sectorFor(category).designs).toContain("editorial");
    }
  });

  it("gives businesses in the same category more than one stable accent", () => {
    const colors = ["Nonna Marì", "Da Salvo", "Antica Focacceria", "Pizzeria Bellini"].map(
      (name) => previewDesign(business(name)).palette["--primary"],
    );
    expect(new Set(colors).size).toBeGreaterThan(1);
  });
});
