import { describe, expect, it } from "vitest";
import { FLOWS, planFor, sectionsFor, sectorFor } from "@/lib/sectors";
import { CATEGORIES } from "@/lib/leads-data";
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
  it("gives each of the nine search categories the owner's own section list", () => {
    const ids = (c: string) => sectionsFor(sectorFor(c)).map((k) => (typeof k === "string" ? k : k.id));
    for (const c of CATEGORIES) {
      const order = ids(c);
      expect(planFor(sectorFor(c)), c).toBeDefined();
      expect(new Set(order).size).toBe(order.length);
      expect(order.at(-1)).toBe("contacts");
      expect(order.indexOf("pitch")).toBeGreaterThan(0);
      expect(order.indexOf("pitch")).toBeLessThan(order.length - 1);
    }
    expect(ids("Ristoranti & Pizzerie")).toEqual(["menu", "story", "pitch", "carousel", "prenota", "hours", "contacts"]);
    expect(ids("Bar")).toEqual(["menu", "eventi", "pitch", "carousel", "hours", "contacts"]);
    expect(ids("Idraulici")).toEqual(["services", "zone", "pitch", "perks", "reviews", "contacts"]);
    expect(ids("Meccanici & Carrozzerie")).toEqual(["services", "extra", "pitch", "marchi", "reviews", "mosaic", "hours", "contacts"]);
    expect(ids("Parrucchieri & Barbieri")).toEqual(["menu", "carousel", "pitch", "team", "prodotti", "hours", "contacts"]);
    expect(ids("Centri Estetici")).toEqual(["services", "tecnologie", "pitch", "regali", "carousel", "menu", "hours", "contacts"]);
    expect(ids("Dentisti")).toEqual(["services", "team", "pitch", "carousel", "reviews", "urgenze", "hours", "contacts"]);
    expect(ids("Nutrizionisti")).toEqual(["percorsi", "percorso", "pitch", "story", "faq", "reviews", "contacts"]);
    expect(ids("Palestre")).toEqual(["spazi", "carousel", "corsi", "menu", "pitch", "istruttori", "hours", "contacts"]);
  });
  it("keeps the generic flows for sectors outside the nine categories", () => {
    expect(planFor(sectorFor("Avvocato"))).toBeUndefined();
    expect(sectionsFor(sectorFor("Avvocato"))).toBe(FLOWS.trust);
  });
});
