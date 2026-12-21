import { decodePreview, themeFor, type PreviewTheme } from "./site-preview";
import { sectorFor } from "./sectors";
import food from "@/assets/preview-food-share.asset.json";
import food2 from "@/assets/preview-food-2-share.asset.json";
import food3 from "@/assets/preview-food-3-share.asset.json";
import beauty from "@/assets/preview-beauty-share.asset.json";
import beauty2 from "@/assets/preview-beauty-2-share.asset.json";
import health from "@/assets/preview-health-share.asset.json";
import health2 from "@/assets/preview-health-2-share.asset.json";
import craft from "@/assets/preview-craft-share.asset.json";
import craft2 from "@/assets/preview-craft-2-share.asset.json";
import craft3 from "@/assets/preview-craft-3-share.asset.json";

const ORIGIN = "https://streetwise-contact-finder.lovable.app";
const PHOTOS: Record<PreviewTheme, string[]> = {
  food: [food.url, food2.url, food3.url], beauty: [beauty.url, beauty2.url],
  health: [health.url, health2.url], craft: [craft.url, craft2.url, craft3.url],
};
const DETAILS: Record<string, [string, string]> = {
  pizzeria: ["Pizzeria", "Informazioni sulla pizzeria"],
  bar: ["Bar e caffetteria", "Informazioni sul locale"],
  ristorante: ["Ristorante", "Informazioni sul ristorante"],
  barbiere: ["Barbiere", "Informazioni sul barbiere"],
  parrucchiere: ["Parrucchiere", "Informazioni sul salone"],
  estetica: ["Centro estetico", "Informazioni sul centro estetico"],
  dentista: ["Studio dentistico", "Informazioni sullo studio dentistico"],
  nutrizionista: ["Nutrizionista", "Informazioni sullo studio di nutrizione"],
  medico: ["Salute e benessere", "Informazioni sull’attività e i contatti"],
  palestra: ["Palestra e fitness", "Informazioni sul centro e i contatti"],
  studio: ["Studio professionale", "Informazioni sullo studio professionale"],
  urgenze: ["Riparazioni e impianti", "Informazioni sull’attività di assistenza"],
  auto: ["Servizi auto", "Informazioni sull’attività e i contatti"],
  ospitalita: ["Ospitalità", "Informazioni sulla struttura"],
  negozio: ["Negozio", "Informazioni sul negozio"],
  edilizia: ["Edilizia e artigianato", "Informazioni sull’attività artigiana"],
};
const clean = (value: unknown, max: number) => typeof value === "string"
  ? value.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

function sharePhoto(source: string): string | undefined {
  try {
    const url = new URL(source);
    if (url.protocol !== "https:") return undefined;
    // Size the tagged rendition, not the photo displayed in the site.
    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("w", "1200"); url.searchParams.set("h", "630");
      url.searchParams.set("fit", "crop"); url.searchParams.set("q", "82");
    } else if (url.hostname.endsWith(".googleusercontent.com")) {
      url.pathname = url.pathname.replace(/=[^/]*$/, "") + "=w1200-h630-c";
    } else {
      // Free public image resizer, no key or generation: only the already public preview photo.
      const resized = new URL("https://wsrv.nl/");
      resized.search = new URLSearchParams({ url: url.href, w: "1200", h: "630", fit: "cover", output: "jpg", q: "82" }).toString();
      return resized.href;
    }
    return url.href;
  } catch { return undefined; }
}

/** Only the currently accessible public preview supplies metadata; never expose CRM fields or AI claims. */
export function publicPreviewHead(encoded: string | null | undefined, token: string) {
  const data = encoded ? decodePreview(encoded) : null;
  if (!data || !/^[a-f0-9]{32}$/.test(token)) return { meta: [
    { title: "Anteprima non disponibile — LeadHunter" },
    { name: "description", content: "Questa anteprima non è disponibile." },
    { name: "robots", content: "noindex, nofollow, noarchive" },
  ] };
  const [label, intro] = DETAILS[sectorFor(data.c).id] ?? [clean(data.c, 60) || "Attività locale", "Informazioni sull’attività"];
  const name = clean(data.n, 90);
  const town = clean(data.t, 60);
  const title = `${name} — ${label}${town ? ` a ${town}` : ""}`;
  const address = clean(data.a, 120);
  const description = `${intro}: ${name}${town ? ` a ${town}` : ""}.${address ? ` Indirizzo: ${address}.` : ""} Scopri la presentazione e i contatti.`.slice(0, 170);
  const url = `${ORIGIN}/p/${token}`;
  const realPhotos = data.ph?.length ? data.ph : null;
  const stockPhotos = data.sx?.photos?.length ? data.sx.photos.map((p) => p.src) : null;
  const hash = Array.from(data.n).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const fallback = PHOTOS[themeFor(data.c)];
  const photo = realPhotos?.[0] ?? stockPhotos?.[0];
  const image = photo ? sharePhoto(photo) : new URL((hash % 2 ? fallback[fallback.length - 1] : fallback[0])!, ORIGIN).href;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "it_IT" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(image ? [
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: `${name} — ${label}` },
        { name: "twitter:image", content: image },
        { name: "twitter:image:alt", content: `${name} — ${label}` },
      ] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}