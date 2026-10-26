import { describe, expect, it } from "vitest";
import { pickOwnWebsite } from "@/lib/website-check";

describe("pickOwnWebsite", () => {
  it("finds the business's own domain", () => {
    expect(pickOwnWebsite("Pizzeria Da Mario", [
      { url: "https://www.tripadvisor.it/mario" },
      { url: "https://www.pizzeriamario.it/menu" },
    ])).toBe("https://pizzeriamario.it");
  });
  it("ignores directories and social pages", () => {
    expect(pickOwnWebsite("Pizzeria Da Mario", [
      { url: "https://www.facebook.com/pizzeriamario" },
      { url: "https://www.paginegialle.it/mario" },
    ])).toBeUndefined();
  });
  it("ignores unrelated sites", () => {
    expect(pickOwnWebsite("Pizzeria Da Mario", [{ url: "https://www.romatoday.it/x" }])).toBeUndefined();
  });
});
