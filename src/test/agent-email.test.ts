import { describe, expect, it } from "vitest";
import { AGENT_TEMPLATES, agentFirstEmail, hasGoogleReviews, keepLinkAndSignature } from "@/lib/agent-email";
import { CATEGORIES } from "@/lib/leads-data";

const URL = "https://streetwise-contact-finder.lovable.app/p/0123456789abcdef0123456789abcdef";
const base = { name: "da Mario", category: "Ristoranti & Pizzerie", city: "Catania, CT", reviews: 0 } as const;

describe("agent first-contact email", () => {
  it("has one template per category", () => {
    expect(Object.keys(AGENT_TEMPLATES).sort()).toEqual([...CATEGORIES].sort());
  });

  it("uses the lead's real town, link and the owner's signature", () => {
    const { subject, text } = agentFirstEmail(base, URL);
    expect(subject).toBe("Una bozza di sito per Da Mario");
    expect(text).toContain("a Catania.");
    expect(text).not.toContain("Palermo");
    expect(text.split(URL)).toHaveLength(2);
    expect(text).toContain("Gabriele Tarantino");
    expect(text).toContain("Sviluppatore Web & Consulente Digitale");
  });

  it("does not claim a business has no website when the listing omits it", () => {
    expect(agentFirstEmail(base, URL).text).toContain("la scheda pubblica che ho consultato non indica un sito web");
    const withSite = agentFirstEmail({ ...base, website: "https://damario.it" }, URL).text;
    expect(withSite).toContain("datato e non ottimizzato per telefono");
    expect(withSite).not.toContain("non ha ancora un sito");
  });

  it("compliments Google reviews only for a Google listing that has them", () => {
    expect(hasGoogleReviews({ ...base, reviews: 40 })).toBe(true);
    expect(hasGoogleReviews({ ...base, reviews: 40, source: "osm" })).toBe(false);
    expect(hasGoogleReviews({ ...base, reviews: 40, source: "pg" })).toBe(false);
    expect(agentFirstEmail({ ...base, reviews: 40 }, URL).text).toContain("complimenti per le recensioni");
    expect(agentFirstEmail(base, URL).text).not.toContain("recensioni");
    expect(agentFirstEmail({ ...base, reviews: 40, source: "pg" }, URL).text).not.toContain("recensioni");
  });

  it("greets by name only when an owner is saved", () => {
    expect(agentFirstEmail({ ...base, category: "Dentisti", owner: "Luca Bianchi" }, URL).text.startsWith("Buongiorno Dott. Bianchi,")).toBe(true);
    expect(agentFirstEmail({ ...base, category: "Dentisti" }, URL).text.startsWith("Buongiorno,")).toBe(true);
    expect(agentFirstEmail(base, URL).text.startsWith("Buongiorno Gentili Titolari,")).toBe(true);
  });

  it("puts the link and signature back when a rewrite drops them", () => {
    const out = keepLinkAndSignature("Buongiorno, le scrivo per un sito.", URL);
    expect(out).toContain(URL);
    expect(out).toContain("Gabriele Tarantino");
    const kept = agentFirstEmail(base, URL).text;
    expect(keepLinkAndSignature(kept, URL)).toBe(kept);
  });
});
