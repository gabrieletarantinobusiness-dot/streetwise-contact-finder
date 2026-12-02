import type { Lead } from "./leads-data";

const RESERVED = new Set(["p", "reel", "reels", "explore", "stories", "accounts", "tv", "share"]);

/** Extracts the Instagram username from a profile URL, "@handle" or bare handle. */
export function instagramHandle(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  const m = s.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i) ?? s.match(/^@?([A-Za-z0-9._]{1,30})$/);
  const h = m?.[1]?.replace(/\.+$/, "");
  return h && !RESERVED.has(h.toLowerCase()) ? h : undefined;
}

/** Opens the Direct chat with the profile (falls back to the profile in the Instagram app/site). */
export const instagramDmUrl = (handle: string) => `https://ig.me/m/${handle}`;

const PITCHES: ((n: string, c: string, t: string, u: string) => string)[] = [
  (n, _c, t, u) => `Ciao! 👋 Seguo il vostro profilo e mi piace un sacco quello che fate a ${t}. Ho notato che ${n} non ha ancora un sito, così vi ho preparato una bozza gratuita 👉 ${u}\nDateci un'occhiata quando avete 30 secondi, poi mi dite voi 🙂`,
  (n, c, _t, u) => `Ehi ${n}! 🙌 Faccio siti per ${c.toLowerCase()} e mi sono permesso di crearvene uno di prova, già pronto da vedere: ${u}\nNessun impegno, se vi piace ne parliamo!`,
  (n, _c, t, u) => `Ciao! Sono un web designer di zona 😊 Chi cerca su Google a ${t} oggi non trova ${n}, quindi vi ho fatto un'anteprima del sito gratis: ${u}\nVi va di dirmi cosa ne pensate?`,
  (n, _c, _t, u) => `Ciao ${n} ✨ vi ho preparato una sorpresa: la bozza del vostro sito, con menu/servizi e contatti già dentro 👉 ${u}\nÈ gratis da vedere, rispondetemi pure qui in DM!`,
];

/** Short, informal DM pitch with the preview link; the variant follows the lead so neighbours get different texts. */
export function instagramPitch(l: Pick<Lead, "id" | "name" | "category" | "city" | "messageVariant">, previewUrl: string) {
  const seed = l.messageVariant ?? [...l.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const town = (l.city.split(",")[0] ?? l.city).trim() || "in zona";
  return PITCHES[seed % PITCHES.length]!(l.name, l.category, town, previewUrl);
}
