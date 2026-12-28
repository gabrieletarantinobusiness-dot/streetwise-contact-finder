import { themeFor, type PreviewData, type PreviewTheme } from "./site-preview";
import { sectorFor } from "./sectors";
import { PREVIEW_DESIGN_IDS, type PreviewDesignId } from "./preview-custom";

export type { PreviewDesignId } from "./preview-custom";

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

export type PreviewHero = "immersive" | "split" | "editorial" | "poster";
export type PreviewDesign = {
  id: PreviewDesignId;
  hero: PreviewHero;
  services: "bento" | "cards" | "rows";
  font: "modern" | "editorial" | "soft" | "technical" | "product";
  storyFirst: boolean;
  palette: Record<string, string>;
};

const CLIENT_ACCENTS: Record<PreviewTheme, { primary: string; accent: string }[]> = {
  food: [
    { primary: "oklch(0.48 0.15 30)", accent: "oklch(0.82 0.12 82)" },
    { primary: "oklch(0.42 0.11 12)", accent: "oklch(0.84 0.1 70)" },
    { primary: "oklch(0.43 0.1 145)", accent: "oklch(0.86 0.09 93)" },
  ],
  beauty: [
    { primary: "oklch(0.48 0.13 355)", accent: "oklch(0.87 0.08 35)" },
    { primary: "oklch(0.43 0.1 155)", accent: "oklch(0.86 0.08 85)" },
    { primary: "oklch(0.44 0.11 315)", accent: "oklch(0.87 0.08 65)" },
  ],
  health: [
    { primary: "oklch(0.43 0.1 195)", accent: "oklch(0.86 0.09 155)" },
    { primary: "oklch(0.45 0.11 235)", accent: "oklch(0.86 0.08 80)" },
    { primary: "oklch(0.44 0.1 150)", accent: "oklch(0.87 0.08 92)" },
  ],
  craft: [
    { primary: "oklch(0.44 0.13 255)", accent: "oklch(0.84 0.13 82)" },
    { primary: "oklch(0.47 0.11 65)", accent: "oklch(0.86 0.1 135)" },
    { primary: "oklch(0.43 0.1 150)", accent: "oklch(0.86 0.09 90)" },
  ],
};

/** Base semantic tokens for genuinely different art directions; sector colors are merged in below. */
const DESIGN_BASE: Record<PreviewDesignId, Omit<PreviewDesign, "palette"> & { base: Record<string, string> }> = {
  immersive: {
    id: "immersive", hero: "immersive", services: "bento", font: "modern", storyFirst: false,
    base: { "--background": "var(--preview-paper)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-surface)", "--muted": "var(--preview-silver)", "--radius": "0.75rem" },
  },
  split: {
    id: "split", hero: "split", services: "cards", font: "soft", storyFirst: true,
    base: { "--background": "var(--preview-mist)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-paper)", "--muted": "var(--preview-silver)", "--radius": "1.5rem" },
  },
  editorial: {
    id: "editorial", hero: "editorial", services: "rows", font: "editorial", storyFirst: true,
    base: { "--background": "var(--preview-paper)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-mist)", "--muted": "var(--preview-silver)", "--radius": "0.2rem" },
  },
  // Keep legacy design IDs compatible with saved previews; all surfaces use light neutral tokens.
  product: {
    id: "product", hero: "split", services: "bento", font: "product", storyFirst: false,
    base: { "--background": "var(--preview-paper)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-surface)", "--muted": "var(--preview-silver)", "--radius": "0.75rem" },
  },
  productDark: {
    id: "productDark", hero: "immersive", services: "cards", font: "product", storyFirst: true,
    base: { "--background": "var(--preview-mist)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-surface)", "--muted": "var(--preview-silver)", "--radius": "0.75rem" },
  },
  poster: {
    id: "poster", hero: "poster", services: "cards", font: "technical", storyFirst: false,
    base: { "--background": "var(--preview-paper)", "--foreground": "var(--preview-ink)", "--card": "var(--preview-surface)", "--muted": "var(--preview-silver)", "--radius": "1rem" },
  },
};

/** Stable per-business design: a shared link keeps the same look, while different leads get different layouts. */
export function previewDesign(d: Pick<PreviewData, "n" | "c" | "t" | "custom">): PreviewDesign {
  const sector = sectorFor(d.c);
  const ids = sector.designs;
  let hash = 0;
  for (const ch of `${d.n}|${d.c}|${d.t}`.toLowerCase()) hash = (Math.imul(hash, 31) + (ch.codePointAt(0) ?? 0)) >>> 0;
  const automaticId = ids[hash % ids.length] ?? "immersive";
  const theme = themeFor(d.c);
  const accent = CLIENT_ACCENTS[theme][hash % CLIENT_ACCENTS[theme].length]!;
  const id = d.custom?.design && PREVIEW_DESIGN_IDS.includes(d.custom.design) ? d.custom.design : automaticId;
  const { base, ...design } = DESIGN_BASE[id];
  return {
    ...design,
    palette: {
      ...base,
      "--card-foreground": "var(--preview-ink)",
      "--muted-foreground": "var(--preview-quiet)",
      "--border": "var(--preview-line)",
      "--input": "var(--preview-line)",
      "--secondary": "var(--preview-silver)",
      "--secondary-foreground": "var(--preview-ink)",
      "--popover": "var(--preview-surface)",
      "--popover-foreground": "var(--preview-ink)",
      "--primary-foreground": "var(--preview-surface)",
      ...PALETTES[theme],
      "--primary": accent.primary, "--ring": accent.primary, "--accent": accent.accent,
      ...(d.custom?.accent ? { "--primary": d.custom.accent, "--ring": d.custom.accent } : {}),
    },
  };
}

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

export type OpenStatus = { open: boolean; label: string };
const WEEK = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

/** Live "Aperto adesso" badge from the published hours (e.g. "lunedì: 09:00–13:00, 15:00–19:00"). Null when hours are unknown. */
export function openStatus(hours: string[] | undefined, now: Date): OpenStatus | null {
  if (!hours?.length) return null;
  const slots = (day: number) => {
    const line = hours.find((l) => l.toLowerCase().startsWith(WEEK[day]!));
    if (!line) return null;
    return [...line.matchAll(/(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/g)].map((m) => {
      const a = +m[1]! * 60 + +m[2]!; let b = +m[3]! * 60 + +m[4]!;
      if (b <= a) b += 24 * 60;
      return { a, b, from: `${m[1]!.padStart(2, "0")}:${m[2]}` };
    });
  };
  const day = now.getDay(), min = now.getHours() * 60 + now.getMinutes();
  const today = slots(day);
  if (!today) return null;
  const cur = today.find((s) => min >= s.a && min < s.b);
  if (cur) { const e = cur.b % (24 * 60); return { open: true, label: `Aperto adesso · fino alle ${String(Math.floor(e / 60)).padStart(2, "0")}:${String(e % 60).padStart(2, "0")}` }; }
  const later = today.find((s) => s.a > min);
  if (later) return { open: false, label: `Chiuso · apre oggi alle ${later.from}` };
  for (let k = 1; k <= 7; k++) {
    const s = slots((day + k) % 7)?.[0];
    if (s) return { open: false, label: `Chiuso · apre ${k === 1 ? "domani" : WEEK[(day + k) % 7]} alle ${s.from}` };
  }
  return null;
}

/** Strength badges from real data first (WhatsApp, hours, rating, address); sector promises are phrased as what the site offers. */
export function strengths(d: PreviewData): { title: string; text: string }[] {
  const t = themeFor(d.c);
  const out: { title: string; text: string }[] = [];
  if (d.v > 0 && d.r >= 4) out.push({ title: `${d.r.toFixed(1)}★ dai clienti`, text: `Media di ${d.v} recensioni pubbliche.` });
  if (d.p) out.push({ title: "Risposta diretta", text: "Chiami o scrivi e parli subito con noi." });
  if (d.h?.length) out.push({ title: "Orari chiari", text: "Sai sempre quando trovarci aperti." });
  out.push({ title: "Nel cuore della zona", text: `Ci trovi in ${d.a}.` });
  const sector = { food: ["Prenoti in un attimo", "Tavolo o asporto, scegli tu."], beauty: ["Appuntamento su misura", "Scegli giorno e ora che preferisci."], health: ["Percorso personalizzato", "Ti ascoltiamo prima di proporre."], craft: ["Preventivo chiaro", "Sai prima quanto spendi."] }[t];
  out.push({ title: sector[0]!, text: sector[1]! });
  return out.slice(0, 4);
}
