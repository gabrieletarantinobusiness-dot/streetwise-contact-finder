import { describe, it, expect } from "vitest";
import { openStatus } from "@/lib/site-engine";
const H = ["lunedì: 09:00–13:00, 15:00–19:00", "martedì: 09:00–13:00", "domenica: Chiuso"];
describe("openStatus", () => {
  it("open during a slot", () => expect(openStatus(H, new Date(2026, 11, 7, 10, 0))).toEqual({ open: true, label: "Aperto adesso · fino alle 13:00" }));
  it("closed between slots", () => expect(openStatus(H, new Date(2026, 11, 7, 14, 0))?.label).toBe("Chiuso · apre oggi alle 15:00"));
  it("closed after last slot points to tomorrow", () => expect(openStatus(H, new Date(2026, 11, 7, 20, 0))?.label).toBe("Chiuso · apre domani alle 09:00"));
  it("unknown hours give null", () => expect(openStatus(undefined, new Date())).toBeNull());
});
