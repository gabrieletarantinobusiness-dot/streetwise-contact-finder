import { describe, expect, it } from "vitest";
import { ACTIVATION_WHATSAPP, activationWhatsAppUrl } from "@/lib/preview-activation";

describe("preview activation", () => {
  it("opens the owner's WhatsApp with the selected business's request", () => {
    expect(ACTIVATION_WHATSAPP).toBe("393881912556");
    const link = activationWhatsAppUrl(ACTIVATION_WHATSAPP, "Carrozzeria R&S Center");
    expect(link).not.toBeNull();
    const url = new URL(link ?? "https://invalid.test");
    expect(url.origin + url.pathname).toBe("https://wa.me/393881912556");
    expect(url.searchParams.get("text")).toBe("Ciao Gabriele, ho visto la bozza per Carrozzeria R&S Center, parliamone per metterla online.");
  });

  it("does not create a contact link without a valid owner number", () => {
    for (const phone of ["", "123", "https://example.com", "+39<script>"]) {
      expect(activationWhatsAppUrl(phone, "Studio Palermo")).toBeNull();
    }
  });
});