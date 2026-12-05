import { describe, expect, it } from "vitest";
import { applyStudioCustomization, parseStudioEdit } from "@/lib/studio-chat";
import type { AiContent } from "@/lib/ai-content";

const content: AiContent = {
  headline: "La tua officina a Palermo",
  subheadline: "Interventi chiari e appuntamenti semplici.",
  tagline: "Diagnosi chiara, lavoro puntuale.",
  story: "Una storia da confermare con l’attività.",
  services: ["Tagliandi", "Freni", "Diagnosi"],
  menuTitle: "Servizi",
  menu: [
    { title: "Manutenzione", items: [{ name: "Tagliando", desc: "Controllo completo", price: "Su preventivo" }] },
    { title: "Riparazioni", items: [{ name: "Freni", desc: "Controllo e sostituzione", price: "Su preventivo" }] },
  ],
  timeline: [
    { title: "Ascolto", text: "Raccogliamo le informazioni." },
    { title: "Diagnosi", text: "Verifichiamo il problema." },
    { title: "Intervento", text: "Confermiamo tempi e lavoro." },
  ],
  faq: [
    { q: "Serve un appuntamento?", a: "Contattaci per verificare la disponibilità." },
    { q: "Il preventivo è vincolante?", a: "No, puoi valutarlo liberamente." },
    { q: "Lavorate su tutte le auto?", a: "Chiamaci per verificare il modello." },
  ],
  steps: [
    { title: "Contatto", text: "Raccontaci cosa serve." },
    { title: "Controllo", text: "Verifichiamo il veicolo." },
    { title: "Conferma", text: "Decidi se procedere." },
  ],
};

const rawResult = {
  content: { ...content, headline: "Tagliando senza sorprese" },
  custom: {
    design: "productDark",
    accent: "#12ab78",
    cta: "Prenota il controllo",
    phone: null,
    whatsapp: null,
    address: null,
    calLink: null,
    typebotId: null,
  },
  photoMode: "keep",
  summary: "Titolo, stile e pulsante aggiornati.",
};

describe("Studio chat edits", () => {
  it("converts nullable overrides and preserves uploaded photos on unrelated edits", () => {
    const edit = parseStudioEdit(rawResult);
    const next = applyStudioCustomization({ photos: ["data:image/webp;base64,UklGRiQAAABXRUJQVlA4"], phone: "3331234567" }, edit);
    expect(edit.content.headline).toBe("Tagliando senza sorprese");
    expect(next.design).toBe("productDark");
    expect(next.phone).toBeUndefined();
    expect(next.photos).toEqual(["data:image/webp;base64,UklGRiQAAABXRUJQVlA4"]);
  });

  it("supports explicit sector photos and lead-photo restoration without inventing URLs", () => {
    const current = { photos: ["https://example.com/uploaded.jpg"] };
    const sector = applyStudioCustomization(current, parseStudioEdit({ ...rawResult, photoMode: "sector" }));
    const lead = applyStudioCustomization(current, parseStudioEdit({ ...rawResult, photoMode: "lead" }));
    expect(sector.photos).toEqual([]);
    expect(lead.photos).toBeUndefined();
  });

  it("rejects invalid model output instead of replacing a valid preview", () => {
    expect(() => parseStudioEdit({ ...rawResult, custom: { ...rawResult.custom, accent: "red" } })).toThrow();
    expect(() => parseStudioEdit({ ...rawResult, content: { ...content, services: ["Solo uno"] } })).toThrow();
  });
});
