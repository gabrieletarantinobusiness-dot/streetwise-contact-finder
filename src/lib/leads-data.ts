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
  placeId?: string;
  googleMapsUri?: string;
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
  if (l.googleMapsUri?.startsWith("https://") && ["www.google.com", "maps.google.com", "maps.app.goo.gl"].includes(new URL(l.googleMapsUri).hostname)) return l.googleMapsUri;
  // With a Place ID, Google resolves the exact business; the query text is only a
  // display hint, so use the precise business name — including the street address
  // can make Google open the street instead of the listing.
  const query = l.placeId ? l.name : `${l.name} ${l.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}${l.placeId ? `&query_place_id=${encodeURIComponent(l.placeId)}` : ""}`;
}

export function whatsappUrl(l: Lead) {
  const phone = (l.phone ?? "").replace(/\D/g, "");
  const text = `Buongiorno ${l.name}, ho visto la vostra scheda su Google e ho notato che non avete ancora un sito web. Realizzo siti per attività come la vostra: posso mostrarvi gratis un'anteprima di come potrebbe essere il vostro?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
