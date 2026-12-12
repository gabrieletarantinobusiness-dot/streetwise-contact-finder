import { describe, expect, it } from "vitest";
import { sectorFor } from "@/lib/sectors";
import { previewDesign } from "@/lib/site-engine";

describe("sector-specific previews", () => {
  it("gives different categories different sectors and colors", () => {
    const cats = ["Pizzeria", "Barbiere", "Dentista", "Idraulico", "Avvocato", "Palestra"];
    const ids = new Set(cats.map((c) => sectorFor(c).id));
    expect(ids.size).toBe(cats.length);
    const prim = new Set(cats.map((c) => previewDesign({ n: "X", c, t: "Roma" }).palette["--primary"]));
    expect(prim.size).toBe(cats.length);
  });
  it("picks layouts only from the sector's own designs", () => {
    for (const n of ["A", "B", "C", "D"]) expect(sectorFor("Dentista").designs).toContain(previewDesign({ n, c: "Dentista", t: "Roma" }).id);
  });
});
