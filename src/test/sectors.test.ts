import { describe, expect, it } from "vitest";
import { FLOWS, sectorFor } from "@/lib/sectors";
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
  it("keeps the lost-customers box right between the story and the services in every page order", () => {
    for (const order of Object.values(FLOWS)) {
      const at = order.indexOf("pitch");
      expect(order[at - 1]).toBe("story");
      expect(order[at + 1]).toBe("services");
      expect(new Set(order).size).toBe(order.length);
    }
  });
  it("gives food, salons and trades different page orders and one description per service", () => {
    const flows = ["Pizzeria", "Parrucchiere", "Idraulico"].map((c) => sectorFor(c).flow);
    expect(flows).toEqual(["menu", "showcase", "trust"]);
    for (const c of ["Pizzeria", "Bar", "Ristorante", "Barbiere", "Parrucchiere", "Centro estetico", "Dentista", "Fisioterapista", "Palestra", "Avvocato", "Idraulico", "Officina", "Hotel", "Fioraio", "Imbianchino", "Altro"]) {
      const s = sectorFor(c);
      expect(s.details).toHaveLength(s.services.length);
    }
  });
});
