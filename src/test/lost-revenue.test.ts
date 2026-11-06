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
