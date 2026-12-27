import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import JSZip from "jszip";
import { buildSiteZip, standalonePage } from "@/lib/site-export";

const page = readFileSync("src/routes/anteprima.tsx", "utf8");
const css = readFileSync("src/styles.css", "utf8");
const root = readFileSync("src/routes/__root.tsx", "utf8");

describe("Preview mobile optimization", () => {
  it("measures the preview container instead of using browser viewport breakpoints", () => {
    expect(page).toContain("new ResizeObserver(measure)");
    expect(page).toContain('width >= 640 ? "pv-sm-up"');
    expect(page).toContain('width >= 768 ? "pv-md-up"');
    expect(page).toContain('width >= 1024 ? "pv-lg-up"');
    expect(page).toContain('width < 768 ? "pv-mobile"');
    expect(page).toContain("pv-md:hidden");
    expect(page).not.toMatch(/(?<![\w-])(sm|md|lg):/);
    expect(page).not.toMatch(/(?<![\w\d.-])\d+(?:\.\d+)?vw\b/);
    expect(page).toContain("11cqw");
    expect(page).toContain("78cqw");
  });

  it("styles compact previews for touch and safe-area insets", () => {
    expect(css).toContain("@custom-variant pv-sm (&:where(.pv-sm-up, .pv-sm-up *))");
    expect(css).toContain("@custom-variant pv-md (&:where(.pv-md-up, .pv-md-up *))");
    expect(css).toContain("@custom-variant pv-lg (&:where(.pv-lg-up, .pv-lg-up *))");
    expect(css).toContain(".studio-preview { isolation: isolate; container-type: inline-size; }");
    expect(css).toContain(".pv-mobile .pv-tilt { transform: none !important; will-change: auto; }");
    expect(css).toContain("min-height: 2.75rem");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).not.toContain("@media (max-width: 767px)");
    expect(css).not.toMatch(/clamp\([^)]*\d+(?:\.\d+)?vw/);
  });

  it("keeps mobile layout hooks in standalone exports and sets safe-area viewport", async () => {
    const out = standalonePage(page);
    expect(out).toContain("pv-mobile");
    expect(out).toContain("pv-md:hidden");
    expect(root).toContain("viewport-fit=cover");
    expect(root).toContain("const isPreview = useRouterState");

    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new TextEncoder().encode("image").buffer })));
    const { blob } = await buildSiteZip("Nonna Marì", "encoded-data");
    const zip = await JSZip.loadAsync(blob);
    expect(await zip.file("index.html")!.async("string")).toContain("viewport-fit=cover");
    expect(zip.file("src/styles.css")).not.toBeNull();
    expect(await zip.file("src/PreviewPage.tsx")!.async("string")).toContain("pv-mobile");
    vi.unstubAllGlobals();
  });
});
