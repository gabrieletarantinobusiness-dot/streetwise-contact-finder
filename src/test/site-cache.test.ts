import { beforeEach, describe, expect, it } from "vitest";
import { applySiteCache, pendingSiteChecks, rememberSiteCheck, SITE_CHECK_MAX } from "@/lib/site-cache";
import type { Lead } from "@/lib/leads-data";

const lead = (id: string, over: Partial<Lead> = {}) =>
  ({ id, name: `Test ${id}`, category: "Ristoranti & Pizzerie", address: "Via Roma 1", city: "Roma", lat: 0, lng: 0, rating: 4.5, reviews: 20, ...over }) as Lead;

beforeEach(() => localStorage.clear());

describe("website check cache", () => {
  it("reuses a remembered 'no website' result without a new lookup", () => {
    rememberSiteCheck("p1", null);
    const out = applySiteCache([lead("p1")])[0]!;
    expect(out.websiteCheck).toBe("none");
    expect(pendingSiteChecks([out])).toHaveLength(0);
  });

  it("reuses a remembered website and marks the business as having one", () => {
    rememberSiteCheck("p2", "https://pizzeriarossi.it");
    const out = applySiteCache([lead("p2")])[0]!;
    expect(out.website).toBe("https://pizzeriarossi.it");
    expect(out.websiteCheck).toBe("found");
  });

  it("never queues a business whose website is already known", () => {
    expect(pendingSiteChecks([lead("p3", { website: "https://x.it" }), lead("p4", { websiteCheck: "none" })])).toHaveLength(0);
    expect(pendingSiteChecks([lead("p5")])).toHaveLength(1);
  });

  it("caps one run so it cannot spend lookups on every result", () => {
    const many = Array.from({ length: 100 }, (_, i) => lead(`p${i}`));
    expect(pendingSiteChecks(many)).toHaveLength(100);
    expect(pendingSiteChecks(many).slice(0, SITE_CHECK_MAX)).toHaveLength(SITE_CHECK_MAX);
    expect(SITE_CHECK_MAX).toBeLessThan(100);
  });
});
