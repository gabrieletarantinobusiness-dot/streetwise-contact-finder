import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { standalonePage } from "@/lib/site-export";

describe("site export", () => {
  it("removes the app router from the exported page", () => {
    const out = standalonePage(readFileSync("src/routes/anteprima.tsx", "utf8"));
    expect(out).not.toContain("@tanstack/react-router");
    expect(out).not.toContain("createFileRoute");
    expect(out).toContain("usePreviewRoute()");
    expect(out).toContain("export default PreviewPage;");
  });
});
