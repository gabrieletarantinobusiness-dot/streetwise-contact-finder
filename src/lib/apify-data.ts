import { CATEGORIES, type Category, type Lead } from './leads-data';

export interface ApifyPlace {
  title?: string;
  address?: string;
  street?: string;
  city?: string;
  postalCode?: string;
  phone?: string;
  phoneUnformatted?: string;
  website?: string;
  url?: string;
  placeId?: string;
  totalScore?: number;
  reviewsCount?: number;
  categoryName?: string;
  categories?: string[];
  location?: { lat?: number; lng?: number };
  permanentlyClosed?: boolean;
  imageUrl?: string;
  imageUrls?: string[];
}

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function apifyCategory(place: ApifyPlace, requested: Category[]): Category | undefined {
  if (requested.length === 1) return requested[0];
  const text = normalize([place.categoryName ?? '', ...(place.categories ?? [])].join(' '));
  const matchers: [Category, RegExp][] = [
    ['Ristoranti & Pizzerie', /restaurant|ristorante|pizzeria|pizza|trattoria|food/],
    ['Bar', /\bbar\b|cafe|caffetteria|coffee|pub/],
    ['Idraulici', /plumber|idraulic/],
    ['Meccanici & Carrozzerie', /car repair|meccanic|carrozzer|auto repair/],
    ['Parrucchieri & Barbieri', /hair|barber|parrucchier|barbiere/],
    ['Centri Estetici', /beauty|estetic|nail|spa/],
    ['Nutrizionisti', /nutrizion|nutritionist|dietitian|dietician|dietolog|dietist/],
    ['Dentisti', /dentist|dental|dentista/],
    ['Palestre', /gym|fitness|palestra/],
  ];
  return matchers.find(([, pattern]) => pattern.test(text))?.[0];
}

/** Real listing photos (https only, deduplicated, max 6). */
export function apifyPhotos(place: ApifyPlace): string[] {
  const all = [place.imageUrl, ...(Array.isArray(place.imageUrls) ? place.imageUrls : [])];
  return [...new Set(all.filter((u): u is string => typeof u === 'string' && /^https:\/\//.test(u)))].slice(0, 6);
}

export function apifyLead(place: ApifyPlace, query: string, requested: Category[]): Lead | null {
  if (!place.title || place.permanentlyClosed) return null;
  const lat = place.location?.lat;
  const lng = place.location?.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const category = apifyCategory(place, requested);
  if (!category || !CATEGORIES.includes(category)) return null;
  const address = place.address ?? [place.street, place.postalCode, place.city].filter(Boolean).join(', ');
  const photos = apifyPhotos(place);
  const stable = place.placeId ?? place.url ?? `${place.title}|${address}`;
  return {
    id: `apify:${stable}`,
    ...(place.placeId ? { placeId: place.placeId } : {}),
    source: 'apify',
    name: place.title,
    category,
    city: place.city || query,
    address,
    lat, lng,
    ...(place.phone || place.phoneUnformatted ? { phone: place.phone ?? place.phoneUnformatted } : {}),
    ...(place.website ? { website: place.website } : {}),
    ...(place.url ? { googleMapsUri: place.url } : {}),
    rating: typeof place.totalScore === 'number' ? place.totalScore : 0,
    reviews: typeof place.reviewsCount === 'number' ? place.reviewsCount : 0,
    ...(photos.length ? { place: { photos, reviews: [], fetchedAt: new Date().toISOString() } } : {}),
  };
}

export function apifyLeads(value: unknown, query: string, requested: Category[]): Lead[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const lead = apifyLead(item as ApifyPlace, query, requested);
    if (!lead || seen.has(lead.id)) return [];
    seen.add(lead.id);
    return [lead];
  }).slice(0, 100);
}
