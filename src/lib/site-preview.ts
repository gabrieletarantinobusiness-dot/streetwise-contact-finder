import type { Lead } from "./leads-data";
import type { AiContent } from "./ai-content";

/** Minimal business data embedded in the shareable preview link (no server storage, zero cost). */
export interface PreviewData {
  src?: "osm";
  n: string; // name
  c: string; // category
  a: string; // address
  t: string; // city
  p?: string; // phone
  r: number; // rating
  v: number; // reviews
  m?: string; // google maps url
  lat: number;
  lng: number;
  ph?: string[]; // real Google Maps photos
  h?: string[]; // opening hours lines
  s?: string; // google description
  rv?: { a: string; r: number; t: string }[]; // real reviews
  ig?: string;
  fb?: string;
  ai?: AiContent; // tailored texts
}

export function previewFromLead(l: Lead): PreviewData {
  const pl = l.place;
  return {
    n: l.name, c: l.category, a: l.address, t: l.city, r: l.rating, v: l.reviews, lat: l.lat, lng: l.lng,
    ...(l.phone ? { p: l.phone } : {}),
    ...(l.source === "osm" ? { src: "osm" as const, m: `https://www.openstreetmap.org/${(l.osmId ?? l.id).split(":").slice(1).join("/")}` } : l.googleMapsUri ? { m: l.googleMapsUri } : {}),
    ...(pl?.photos.length ? { ph: pl.photos } : {}),
    ...(pl?.hours?.length ? { h: pl.hours } : {}),
    ...(pl?.summary ? { s: pl.summary } : {}),
    ...(pl?.reviews.length ? { rv: pl.reviews } : {}),
    ...(l.instagram ? { ig: l.instagram } : {}),
    ...(l.facebook ? { fb: l.facebook } : {}),
    ...(l.aiContent ? { ai: l.aiContent } : {}),
  };
}

export function encodePreview(d: PreviewData): string {
  const bytes = new TextEncoder().encode(JSON.stringify(d));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodePreview(s: string): PreviewData | null {
  try {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    if (typeof d?.n !== "string" || typeof d?.c !== "string") return null;
    return d as PreviewData;
  } catch {
    return null;
  }
}

export type PreviewTheme = "food" | "craft" | "beauty" | "health";
export function themeFor(category: string): PreviewTheme {
  if (/ristorant|pizzeri|bar\b|trattoria|osteria|pub\b|caff/i.test(category)) return "food";
  if (/parrucchier|barbier|estetic|beauty|unghie|nail/i.test(category)) return "beauty";
  if (/dentist|palestr|fisioterap|medic|clinic|studio/i.test(category)) return "health";
  return "craft";
}

export const THEME_COPY: Record<PreviewTheme, { tagline: string; services: string[]; cta: string }> = {
  food: { tagline: "Sapori autentici, ogni giorno.", services: ["Menu della casa", "Prenotazione tavoli", "Asporto e consegna"], cta: "Prenota un tavolo" },
  beauty: { tagline: "Il tuo momento di bellezza.", services: ["Trattamenti su misura", "Prodotti professionali", "Prenotazione rapida"], cta: "Prenota un appuntamento" },
  health: { tagline: "Professionalità e cura per te.", services: ["Consulenza personalizzata", "Staff qualificato", "Orari flessibili"], cta: "Richiedi una visita" },
  craft: { tagline: "Interventi rapidi, lavoro garantito.", services: ["Preventivi gratuiti", "Interventi in zona", "Assistenza affidabile"], cta: "Richiedi un preventivo" },
};

/** Stima prudente del fatturato perso ogni mese senza sito (valori indicativi, dichiarati come stima). */
export const LOSS_ASSUMPTIONS: Record<PreviewTheme, { searches: number; ticket: number; conversion: number }> = {
  food: { searches: 900, ticket: 25, conversion: 0.08 },
  beauty: { searches: 400, ticket: 45, conversion: 0.06 },
  health: { searches: 300, ticket: 70, conversion: 0.05 },
  craft: { searches: 250, ticket: 150, conversion: 0.04 },
};
export const LOST_SHARE = 0.4;
export function estimateLostRevenue(theme: PreviewTheme, reviews: number) {
  const a = LOSS_ASSUMPTIONS[theme];
  const boost = 1 + Math.min(1, Math.max(0, reviews) / 500);
  const searches = Math.round(a.searches * boost);
  const lostCustomers = Math.round(searches * LOST_SHARE * a.conversion);
  return { searches, lostCustomers, ticket: a.ticket, monthly: lostCustomers * a.ticket, yearly: lostCustomers * a.ticket * 12 };
}
