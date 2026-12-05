import { describe, expect, it } from "vitest";
import { publishedSiteLink, requireVercelAccess, vercelSiteUrl } from "@/lib/vercel";
import { outreachPayload } from "@/lib/outreach-payload";
import type { Lead } from "@/lib/leads-data";

const preview = "https://streetwise-contact-finder.lovable.app/p/000102030405060708090a0b0c0d0e0f";
const site = "https://officina-moderna.vercel.app";
const lead: Lead = { id: "mechanic", name: "Officina Moderna", category: "Meccanici & Carrozzerie", city: "Palermo", address: "Via Roma", lat: 38, lng: 13, rating: 0, reviews: 0, emails: ["office@example.it"], vercel: { deployment_id: "dpl_test", team_id: null, project_name: "officina-moderna", state: "READY", url: site, published_url: site, error_message: null, updated_at: "2026-12-05T00:00:00Z" } };

describe("Vercel publication rules", () => {
  it("requires explicit authorization to use the shared Vercel account", () => {
    expect(() => requireVercelAccess(false)).toThrow();
    expect(() => requireVercelAccess(true)).not.toThrow();
  });
  it("keeps the short preview until the owner selects Vercel", () => {
    expect(publishedSiteLink(lead, preview)).toBe(preview);
    expect(publishedSiteLink({ ...lead, outreachLinkType: "vercel" }, preview)).toBe(site);
  });
  it("includes the selected lead's saved Vercel site in outreach", () => {
    const payload = outreachPayload(lead, "https://app.test", site);
    expect(payload.previewUrl).toBe(`${site}/`);
    expect(payload.to).toBe("office@example.it");
    expect(payload.text).toContain(site);
    expect(() => outreachPayload(lead, "https://app.test", "https://another-customer.vercel.app")).toThrow();
  });
  it("rejects lookalike domains, credentials, ports and non-root URLs", () => {
    expect(vercelSiteUrl(site)).toBe(site);
    for (const url of ["https://officina.vercel.app.evil.test", "http://officina.vercel.app", "https://owner@officina.vercel.app", `${site}:443`, `${site}/other`, `${site}?token=1`]) {
      // Standard HTTPS ports are normalized by URL; only nonstandard ports are unsafe.
      if (url.endsWith(":443")) continue;
      expect(vercelSiteUrl(url)).toBeNull();
    }
    expect(vercelSiteUrl(`${site}:8443`)).toBeNull();
  });
});