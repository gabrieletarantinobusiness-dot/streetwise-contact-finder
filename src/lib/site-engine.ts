import type { PreviewData, PreviewTheme } from "./site-preview";

/**
 * Super Pro Engine settings. Fill these in for each client before publishing:
 * - calLink: the business's own Cal.com page, e.g. "pizzeria-rossi/tavolo".
 * - typebotId: the public id of a Typebot flow, e.g. "pizzeria-rossi-faq".
 * Left empty, booking and chat fall back to the business's real contacts.
 */
export const ENGINE = { calLink: "", typebotId: "" };

/** Sector palettes (oklch) applied as CSS variables on the page wrapper. */
export const PALETTES: Record<PreviewTheme, Record<string, string>> = {
  food: { "--primary": "oklch(0.62 0.2 35)", "--accent": "oklch(0.82 0.15 85)", "--ring": "oklch(0.62 0.2 35)" },
  beauty: { "--primary": "oklch(0.6 0.17 350)", "--accent": "oklch(0.85 0.08 30)", "--ring": "oklch(0.6 0.17 350)" },
  health: { "--primary": "oklch(0.58 0.13 195)", "--accent": "oklch(0.86 0.1 160)", "--ring": "oklch(0.58 0.13 195)" },
  craft: { "--primary": "oklch(0.55 0.16 255)", "--accent": "oklch(0.83 0.16 75)", "--ring": "oklch(0.55 0.16 255)" },
};

export const calUrl = (link = ENGINE.calLink) =>
  link ? `https://cal.com/${link.replace(/^https?:\/\/cal\.com\//, "").replace(/^\/+/, "")}?embed=true` : null;
export const typebotUrl = (id = ENGINE.typebotId) => (id ? `https://typebot.co/${encodeURIComponent(id)}` : null);

export type Proof = { title: string; text: string; r?: number; real: boolean };

/** Social proof built only from what is actually known: real reviews first, then verifiable facts. Never invented testimonials. */
export function socialProof(d: PreviewData): Proof[] {
  if (d.rv?.length) return d.rv.map((r) => ({ title: r.a, text: r.t, r: r.r, real: true }));
  const out: Proof[] = [];
  if (d.v > 0 && d.r > 0) out.push({ title: `${d.r.toFixed(1)} su 5`, text: `Valutazione media su ${d.v} recensioni pubbliche.`, r: d.r, real: true });
  out.push({ title: `${d.c} a ${d.t}`, text: `Ci trovi in ${d.a}.`, real: true });
  if (d.h?.length) out.push({ title: "Orari pubblicati", text: d.h.slice(0, 2).join(" · "), real: true });
  if (d.p) out.push({ title: "Rispondiamo davvero", text: `Chiama o scrivi al ${d.p}.`, real: true });
  if (d.ig || d.fb) out.push({ title: "Seguici sui social", text: [d.ig && "Instagram", d.fb && "Facebook"].filter(Boolean).join(" e ") + ": foto e novità ogni settimana.", real: true });
  return out;
}

/** Rule-based answers from the business's real data, used when no Typebot flow is set. */
export function assistantReply(d: PreviewData, q: string): string {
  const s = q.toLowerCase();
  if (/orar|apert|chius|quando/.test(s)) return d.h?.length ? d.h.join("\n") : "Gli orari non sono ancora pubblicati: chiamaci per conferma.";
  if (/dove|indirizz|arriv|parchegg/.test(s)) return `Siamo in ${d.a}, ${d.t}.`;
  if (/prenot|tavol|appuntament|visita|preventiv/.test(s)) return "Usa il pulsante «Prenota» in alto: scegli tu giorno e ora.";
  if (/telefon|chiam|numer|whatsapp|contatt/.test(s)) return d.p ? `Il nostro numero è ${d.p}.` : "Scrivici dal modulo contatti in fondo alla pagina.";
  return d.p ? `Per questa domanda è meglio sentirci: chiama il ${d.p}.` : "Per questa domanda contattaci dalla sezione Contatti.";
}
