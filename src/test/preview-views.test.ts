import { expect, it } from "vitest";
import { recentPreviewFirst } from "@/lib/preview-views";

it("orders leads by last opening, with unopened leads last without mutating CRM order", () => {
  const leads = [{ id: "none" }, { id: "old" }, { id: "recent" }];
  const stats = {
    old: { views_count: 4, first_viewed_at: null, last_viewed_at: "2026-12-05T12:00:00Z" },
    recent: { views_count: 1, first_viewed_at: null, last_viewed_at: "2026-12-05T15:00:00Z" },
  };
  expect(recentPreviewFirst(leads, stats).map(l => l.id)).toEqual(["recent", "old", "none"]);
  expect(leads.map(l => l.id)).toEqual(["none", "old", "recent"]);
});