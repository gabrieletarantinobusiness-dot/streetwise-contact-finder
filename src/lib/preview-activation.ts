/** Owner contact only: never fall back to the business's phone number. */
export const ACTIVATION_WHATSAPP = "393881912556";

export function activationWhatsAppUrl(phone: string, businessName: string): string | null {
  const digits = phone.replace(/[\s()+.-]/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  const message = `Ciao Gabriele, ho visto la bozza per ${businessName}, parliamone per metterla online.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}