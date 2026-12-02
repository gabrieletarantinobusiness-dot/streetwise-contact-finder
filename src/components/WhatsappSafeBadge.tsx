import { whatsappSafe, type Lead } from "@/lib/leads-data";

/** Clear badge for leads reachable on WhatsApp: listed WhatsApp number or an Italian mobile. */
export function WhatsappSafeBadge({ lead }: { lead: Lead }) {
  const wa = whatsappSafe(lead);
  if (!wa) return null;
  return wa.verified
    ? <span className="inline-block rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold text-success" title="Numero indicato come WhatsApp nella scheda">✓ WhatsApp verificato</span>
    : <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success" title="Cellulare (prefisso 3): può avere WhatsApp, non garantito">📱 Cellulare</span>;
}
