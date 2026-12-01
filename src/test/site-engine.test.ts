import { describe, expect, it } from "vitest";
import { socialProof, calUrl, typebotUrl, assistantReply } from "@/lib/site-engine";
import type { PreviewData } from "@/lib/site-preview";

const base: PreviewData = { n: "Pizzeria", c: "Pizzeria", a: "Via Roma 1", t: "Palermo", r: 0, v: 0, lat: 0, lng: 0, p: "+39 091 123" };

describe("Super Pro Engine", () => {
  it("never invents testimonials when no reviews exist", () => {
    const p = socialProof(base);
    expect(p.every((x) => !x.r)).toBe(true);
    expect(p.map((x) => x.text).join(" ")).not.toMatch(/recension|stell/i);
  });
  it("uses real reviews when available", () => {
    expect(socialProof({ ...base, rv: [{ a: "Anna", r: 5, t: "Ottima" }] })).toEqual([{ title: "Anna", text: "Ottima", r: 5, real: true }]);
  });
  it("builds booking and chat links only when configured", () => {
    expect(calUrl("")).toBeNull();
    expect(calUrl("https://cal.com/rossi/tavolo")).toBe("https://cal.com/rossi/tavolo?embed=true");
    expect(typebotUrl("")).toBeNull();
    expect(typebotUrl("faq")).toBe("https://typebot.co/faq");
  });
  it("answers from real data only", () => {
    expect(assistantReply(base, "orari?")).toMatch(/non sono ancora pubblicati/);
    expect(assistantReply(base, "dove siete")).toContain("Via Roma 1");
  });
});
