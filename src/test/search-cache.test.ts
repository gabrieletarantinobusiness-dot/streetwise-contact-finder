import { beforeEach, describe, expect, it } from "vitest";
import { clearSnapshot, loadSnapshot, saveSnapshot } from "@/lib/search-cache";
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
});
