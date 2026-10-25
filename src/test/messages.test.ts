import { describe, expect, it } from "vitest";
import { personalizedMessage, VARIANTS } from "@/lib/messages";
import type { Lead } from "@/lib/leads-data";

const lead = (i: number) => ({ id: `p${i}`, name: `Pizzeria ${i}`, city: "Roma", category: "Ristoranti & Pizzerie", reviews: 40, rating: 4.5, phone: "3331234567" }) as unknown as Lead;

describe("messaggi WhatsApp", () => {
  it("ha 20 varianti", () => expect(VARIANTS).toHaveLength(20));
  it("le 20 varianti per lo stesso lead sono tutte diverse", () => {
    const set = new Set(VARIANTS.map((_, v) => personalizedMessage(lead(1), v)));
    expect(set.size).toBe(20);
  });
  it("include il nome del business", () => expect(personalizedMessage(lead(7), 3)).toContain("Pizzeria 7"));
});
