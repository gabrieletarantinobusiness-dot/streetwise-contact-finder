import { describe, it, expect } from "vitest";
import { estimateLostRevenue } from "@/lib/site-preview";
describe("estimateLostRevenue", () => {
  it("pizzeria senza recensioni: 900 ricerche, 40% perso, 8% conversione, 25€", () => {
    expect(estimateLostRevenue("food", 0)).toEqual({ searches: 900, lostCustomers: 29, ticket: 25, monthly: 725, yearly: 8700 });
  });
  it("molte recensioni raddoppiano al massimo le ricerche", () => {
    expect(estimateLostRevenue("food", 5000).searches).toBe(1800);
  });
});

import { estimateLocalDemand } from "@/lib/site-preview";
describe("estimateLocalDemand", () => {
  it("scales searches with the town and category", () => {
    const pa = estimateLocalDemand("Ristoranti & Pizzerie", "Palermo");
    expect(pa.searches).toBe(37800);
    expect(estimateLocalDemand("Ristoranti & Pizzerie", "Paesino").searches).toBe(1500);
    expect(estimateLocalDemand("Idraulici", "Palermo").searches).toBeLessThan(pa.searches);
  });
  it("loses 40% of the neighbourhood searches, 15% of which become customers", () => {
    const r = estimateLocalDemand("Ristoranti & Pizzerie", "Palermo");
    expect(r.lostCustomers).toBe(Math.round(r.reach * 0.4 * 0.15));
    expect(r.monthly).toBe(r.lostCustomers * 25);
    expect(r.reach).toBe(Math.round(37800 / 20));
    expect(r.unit).toBe("coperti");
  });
});
