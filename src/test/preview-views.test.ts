import { beforeEach, expect, it } from "vitest";
import { previewVisitId, recentPreviewFirst } from "@/lib/preview-views";

beforeEach(() => sessionStorage.clear());

it("counts reloads as the same opening in one tab", () => {
  const first = previewVisitId("abc123", sessionStorage);
  expect(previewVisitId("abc123", sessionStorage)).toBe(first);
});

it("uses a separate opening token for another preview or a new session", () => {
  const first = previewVisitId("abc123", sessionStorage);
  expect(previewVisitId("xyz789", sessionStorage)).not.toBe(first);
  sessionStorage.clear();
  expect(previewVisitId("abc123", sessionStorage)).not.toBe(first);
});

it("orders leads by last opening, with unopened leads last without mutating CRM order", () => {
  const leads = [{ id: "none" }, { id: "old" }, { id: "recent" }];
  const stats = {
    old: { views_count: 4, first_viewed_at: null, last_viewed_at: "2026-12-05T12:00:00Z" },
    recent: { views_count: 1, first_viewed_at: null, last_viewed_at: "2026-12-05T15:00:00Z" },
  };
  expect(recentPreviewFirst(leads, stats).map(l => l.id)).toEqual(["recent", "old", "none"]);
  expect(leads.map(l => l.id)).toEqual(["none", "old", "recent"]);
});