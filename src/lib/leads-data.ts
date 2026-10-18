export type Category =
  | "Ristoranti & Pizzerie"
  | "Bar"
  | "Idraulici"
  | "Meccanici & Carrozzerie"
  | "Parrucchieri & Barbieri"
  | "Centri Estetici"
  | "Dentisti"
  | "Palestre";

export const CATEGORIES: Category[] = [
  "Ristoranti & Pizzerie",
  "Bar",
  "Idraulici",
  "Meccanici & Carrozzerie",
  "Parrucchieri & Barbieri",
  "Centri Estetici",
  "Dentisti",
  "Palestre",
];

export interface Lead {
  id: string;
  name: string;
  category: Category;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone?: string | undefined;
  website?: string | undefined;
  rating: number;
  reviews: number;
}

export const CITIES: Record<string, { lat: number; lng: number; aliases: string[] }> = {
  Roma: { lat: 41.9028, lng: 12.4964, aliases: ["roma", "rm", "001"] },
  Milano: { lat: 45.4642, lng: 9.19, aliases: ["milano", "mi", "201"] },
  Napoli: { lat: 40.8518, lng: 14.2681, aliases: ["napoli", "na", "801"] },
  Torino: { lat: 45.0703, lng: 7.6869, aliases: ["torino", "to", "101"] },
  Palermo: { lat: 38.1157, lng: 13.3615, aliases: ["palermo", "pa", "901"] },
};

const NAMES: Record<Category, string[]> = {
  "Ristoranti & Pizzerie": ["Trattoria da Mario", "Pizzeria Il Vesuvio", "Osteria del Borgo", "Pizzeria Bella Napoli", "Ristorante La Pergola", "Trattoria Nonna Rosa", "Pizzeria Da Gennaro", "Osteria dei Sapori"],
  Bar: ["Bar Centrale", "Caffè dello Sport", "Bar Stella", "Bar Pasticceria Aurora", "Caffè Roma", "Bar Tabacchi Il Ritrovo"],
  Idraulici: ["Idraulica Rossi", "Termoidraulica Bianchi", "Pronto Intervento Esposito", "Idraulico Ferrari Impianti", "Idrotermica Russo"],
  "Meccanici & Carrozzerie": ["Autofficina Colombo", "Carrozzeria Moderna", "Officina F.lli Ricci", "Carrozzeria Due Ponti", "Elettrauto Marino"],
  "Parrucchieri & Barbieri": ["Barberia Vintage", "Parrucchiera Simona", "Hair Studio Gloria", "Barber Shop Tony", "Acconciature Daniela"],
  "Centri Estetici": ["Estetica Venere", "Beauty Center Luna", "Centro Estetico Armonia", "Nail & Beauty Chiara"],
  Dentisti: ["Studio Dentistico Dr. Greco", "Odontoiatria Conti", "Studio Dott.ssa Lombardi"],
  Palestre: ["Palestra Olympia", "Fitness Club Energy", "Boxe & Fitness Arena", "CrossFit Leone"],
};

const STREETS = ["Via Roma", "Corso Italia", "Via Garibaldi", "Via Mazzini", "Piazza del Popolo", "Via Verdi", "Via Cavour", "Viale Europa", "Via Dante", "Via Marconi"];

// Deterministic PRNG so data stays stable across reloads and SSR/CSR
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function build(): Lead[] {
  const out: Lead[] = [];
  let i = 0;
  Object.entries(CITIES).forEach(([city, c], ci) => {
    const r = rng(ci * 97 + 13);
    CATEGORIES.forEach((cat) => {
      NAMES[cat].forEach((name) => {
        const dist = r() * 0.25; // ~ up to 28km
        const ang = r() * Math.PI * 2;
        const hasSite = r() < 0.3;
        const hasPhone = r() < 0.88;
        out.push({
          id: `${slug(city)}-${i++}`,
          name,
          category: cat,
          city,
          address: `${STREETS[Math.floor(r() * STREETS.length)]} ${1 + Math.floor(r() * 180)}, ${city}`,
          lat: c.lat + Math.sin(ang) * dist * 0.8,
          lng: c.lng + Math.cos(ang) * dist,
          phone: hasPhone ? `+39 3${Math.floor(r() * 90 + 10)} ${Math.floor(r() * 9000000 + 1000000)}` : undefined,
          website: hasSite ? `https://www.${slug(name)}.it` : undefined,
          rating: Math.round((3.4 + r() * 1.6) * 10) / 10,
          reviews: Math.floor(r() * r() * 320),
        });
      });
    });
  });
  return out;
}

export const ALL_LEADS: Lead[] = build();

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function resolveCity(q: string): string | null {
  const s = q.trim().toLowerCase();
  if (!s) return null;
  for (const [name, c] of Object.entries(CITIES)) {
    if (c.aliases.some((a) => s.startsWith(a) || a.startsWith(s))) return name;
  }
  return null;
}

export function mapsUrl(l: Lead) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name} ${l.address}`)}`;
}

export function whatsappUrl(l: Lead) {
  const phone = (l.phone ?? "").replace(/\D/g, "");
  const text = `Buongiorno ${l.name}, ho visto la vostra scheda su Google e ho notato che non avete ancora un sito web. Realizzo siti per attività come la vostra: posso mostrarvi gratis un'anteprima di come potrebbe essere il vostro?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
