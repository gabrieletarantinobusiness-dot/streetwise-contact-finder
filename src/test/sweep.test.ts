import { describe, expect, it } from "vitest";
import { mergeLeads } from "@/lib/sweep";
import type { Lead } from "@/lib/leads-data";

const lead = (p: Partial<Lead>): Lead => ({ id: "x", name: "Pizza Lab", category: "Ristoranti & Pizzerie", address: "", city: "Bagheria", lat: 0, lng: 0, rating: 0, reviews: 0, ...p });

describe("province sweep merge", () => {
  it("drops a duplicate with the same phone", () => {
    expect(mergeLeads([lead({ id: "pg:a", phone: "091 203131", source: "pg" })], [lead({ id: "osm:node:1", name: "Altro", phone: "+39 091203131", source: "osm" })])).toHaveLength(1);
  });
  it("drops a duplicate with the same name in the same town and fills the website", () => {
    const [m, ...rest] = mergeLeads([lead({ id: "pg:a", source: "pg" })], [lead({ id: "osm:node:1", name: "PIZZA LAB", website: "https://x.it", source: "osm", lat: 38 })]);
    expect(rest).toHaveLength(0);
    expect(m).toMatchObject({ id: "pg:a", website: "https://x.it", lat: 38 });
  });
  it("keeps same-name businesses in different towns", () => {
    expect(mergeLeads([lead({ id: "a" })], [lead({ id: "b", city: "Palermo" })])).toHaveLength(2);
  });
});
