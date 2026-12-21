import { describe, expect, it } from "vitest";
import {
  EMAIL_DAILY_LIMIT,
  EMAIL_VARIANT_COUNT,
  emailDraft,
  emailVariantIndex,
  htmlFromText,
  nextEmailVariant,
  requireEmailAccess,
} from "@/lib/email-message";
import type { Lead } from "@/lib/leads-data";

const lead = (id: string, over: Partial<Lead> = {}) =>
  ({
    id,
    name: `Pizzeria ${id}`,
    category: "Ristoranti & Pizzerie",
    address: "Via Roma 1",
    city: "Roma",
    lat: 0,
    lng: 0,
    rating: 4.6,
    reviews: 32,
    emails: [`titolare.${id}@example.it`],
    ...over,
  }) as Lead;

const PREVIEW = "https://app.test/anteprima?d=abc123";

describe("outreach email drafts", () => {
  it("addresses the first found email and names the business in the subject", () => {
    const d = emailDraft(lead("rossi"), PREVIEW);
    expect(d.to).toBe("titolare.rossi@example.it");
    expect(d.subject).toContain("Pizzeria rossi");
  });

  it("sends the owner's first email: with preview link and 5-minute call, signed", () => {
    const d = emailDraft(lead("bianchi"), PREVIEW);
    expect(d.text).toContain(PREVIEW);
    expect(d.text).toContain("Mi chiamo Gabriele");
    expect(d.text).toContain("chiamata di 5 minuti");
    expect(d.text).toContain("Gabriele Tarantino\nSviluppatore Web & Consulente Digitale");
  });

  it("writes a different subject for each variant", () => {
    const l = lead("verdi");
    const a = emailDraft(l, PREVIEW, 0);
    const b = emailDraft(l, PREVIEW, 1);
    expect(a.subject).not.toBe(b.subject);
  });

  it("keeps a stable variant for the same lead, inside the rotation", () => {
    const l = lead("marrone");
    const v = emailVariantIndex(l);
    expect(emailVariantIndex(l)).toBe(v);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(EMAIL_VARIANT_COUNT);
  });

  it("does not send every lead the same subject", () => {
    const subjects = new Set(Array.from({ length: 20 }, (_, i) => emailDraft(lead(`l${i}`), PREVIEW).subject));
    expect(subjects.size).toBeGreaterThan(1);
  });

  it("moves to the next variant when asked to rewrite", () => {
    const l = lead("gialli");
    const v = emailVariantIndex(l);
    expect(nextEmailVariant(l, v)).toBe((v + 1) % EMAIL_VARIANT_COUNT);
  });

  it("escapes markup so a business name or edit cannot inject HTML", () => {
    const html = htmlFromText('Ciao <img src=x onerror="alert(1)">', PREVIEW, '<script>nap</script>');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;img");
  });

  it("keeps the send cap at the free-plan daily limit", () => {
    expect(EMAIL_DAILY_LIMIT).toBe(300);
  });
});

describe("outreach email access", () => {
  it("blocks accounts that are not on the owner's allowlist", () => {
    expect(() => requireEmailAccess(false)).toThrow();
    expect(() => requireEmailAccess(true)).not.toThrow();
  });
});
