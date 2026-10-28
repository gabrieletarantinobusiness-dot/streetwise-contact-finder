import { beforeEach, describe, expect, it } from "vitest";
import { clearSnapshot, loadSnapshot, saveSnapshot, validSearchRadius } from "@/lib/search-cache";
import type { Lead } from "@/lib/leads-data";

const lead: Lead = {
  id: "p1",
  name: "Pizzeria Test",
  category: "Ristoranti & Pizzerie",
  address: "Via Roma 1",
  city: "Roma",
  lat: 41.9,
  lng: 12.5,
  rating: 4.5,
  reviews: 30,
};

describe("search snapshot cache", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips a saved search", () => {
    saveSnapshot({
      query: "Roma",
      radius: "15",
      cats: ["Bar"],
      city: "Roma",
      center: { lat: 41.9, lng: 12.5 },
      searchRadius: 15,
      leads: [lead],
    });
    const s = loadSnapshot();
    expect(s?.query).toBe("Roma");
    expect(s?.leads).toHaveLength(1);
    expect(s?.leads[0]?.name).toBe("Pizzeria Test");
    expect(s?.savedAt).toBeTruthy();
  });

  it("returns null when nothing was saved", () => {
    expect(loadSnapshot()).toBeNull();
  });

  it("clearSnapshot removes the saved search", () => {
    saveSnapshot({
      query: "Milano",
      radius: "5",
      cats: [],
      city: "Milano",
      center: { lat: 45.4, lng: 9.1 },
      searchRadius: 5,
      leads: [],
    });
    clearSnapshot();
    expect(loadSnapshot()).toBeNull();
  });

  it("returns null for corrupted data", () => {
    localStorage.setItem("leadhunter:lastSearch", "{not json");
    expect(loadSnapshot()).toBeNull();
  });

  const snapshot = {
    query: "Roma", radius: "30", cats: [] as SearchSnapshotCategories,
    city: "Roma", center: { lat: 41.9, lng: 12.5 }, searchRadius: 30, leads: [lead],
  };

  it("restores a non-default radius without dropping saved leads", () => {
    saveSnapshot(snapshot);
    expect(loadSnapshot()?.radius).toBe("30");
    expect(loadSnapshot()?.leads).toHaveLength(1);
  });

  it("repairs an empty radius using the actual searched radius", () => {
    saveSnapshot({ ...snapshot, radius: "" });
    expect(loadSnapshot()?.radius).toBe("30");
    expect(validSearchRadius("", "30")).toBe("30");
  });

  it("saves all selected filters", () => {
    const filters = { noSite: false, phoneOnly: true, minReviews: "25", sort: "reviews" as const, view: "map" as const };
    saveSnapshot({ ...snapshot, filters });
    expect(loadSnapshot()?.filters).toEqual(filters);
  });

  it("retains discovered contacts when a result is updated", () => {
    saveSnapshot(snapshot);
    saveSnapshot({ ...snapshot, leads: [{ ...lead, emails: ["info@example.it"], contactsCheckedAt: "2026-10-28T19:00:00Z" }] });
    expect(loadSnapshot()?.leads[0]?.emails).toEqual(["info@example.it"]);
    expect(loadSnapshot()?.leads[0]?.contactsCheckedAt).toBe("2026-10-28T19:00:00Z");
  });

  it("keeps the search for its owner without showing it to another account", () => {
    saveSnapshot({ ...snapshot, userId: "owner" });
    expect(loadSnapshot("other")).toBeNull();
    expect(loadSnapshot("owner")?.leads).toHaveLength(1);
  });
});
