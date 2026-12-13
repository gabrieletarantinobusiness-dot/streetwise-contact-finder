import { describe, expect, it } from "vitest";
import { publicPreviewHead } from "@/lib/preview-seo";
import { encodePreview, type PreviewData } from "@/lib/site-preview";

const token = "000102030405060708090a0b0c0d0e0f";
const data: PreviewData = { n: "La Piazza", c: "Pizzeria", t: "Palermo", a: "Via Roma 10", r: 0, v: 0, lat: 0, lng: 0 };
const tags = (d: PreviewData) => publicPreviewHead(encodePreview(d), token).meta;
const image = (d: PreviewData) => tags(d).find((tag) => "property" in tag && tag.property === "og:image")?.content;

describe("public preview metadata eligibility and photo selection", () => {
  it("never indexes invalid or revoked previews", () => {
    for (const encoded of [null, "invalid"]) {
      const head = publicPreviewHead(encoded, token);
      expect(head.meta.find((tag) => "name" in tag && tag.name === "robots")?.content).toContain("noindex");
      expect(head.meta.some((tag) => "property" in tag && tag.property === "og:image")).toBe(false);
    }
    expect(publicPreviewHead(encodePreview(data), "old-id").meta.some((tag) => "name" in tag && tag.name === "robots" && tag.content.includes("noindex"))).toBe(true);
  });
  it("prefers the actual displayed photo over sector stock and rejects embedded image data", () => {
    const photo = "https://images.unsplash.com/photo-real";
    const stock = { q: "pizza", photos: [{ src: "https://images.unsplash.com/photo-stock", by: "Author", url: "https://pixabay.com/" }] };
    expect(image({ ...data, ph: [photo], sx: stock })).toBe(`${photo}?w=1200&h=630&fit=crop&q=82`);
    expect(image({ ...data, sx: stock })).toContain("photo-stock");
    expect(image({ ...data, ph: ["data:image/png;base64,abc"] })).toBeUndefined();
    const resized = new URL(image({ ...data, ph: ["https://example.com/photo.jpg"] })!);
    expect(resized.hostname).toBe("wsrv.nl");
    expect(resized.searchParams.get("url")).toBe("https://example.com/photo.jpg");
    expect(resized.searchParams.get("w")).toBe("1200");
    expect(resized.searchParams.get("h")).toBe("630");
    expect(resized.searchParams.get("fit")).toBe("cover");
  });
  it("keeps category fallback photos stable per business and changes them with the displayed theme", () => {
    expect(image(data)).toBe(image({ ...data }));
    expect(image(data)).not.toBe(image({ ...data, c: "Dentista" }));
    expect(image(data)).toMatch(/^https:\/\/streetwise-contact-finder\.lovable\.app\//);
  });
});