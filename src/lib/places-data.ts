import { z } from 'zod';
import { CATEGORIES, type Category, type Lead } from './leads-data';
export const PLACE_TYPES: Record<Category, string[]> = {
  'Ristoranti & Pizzerie': ['restaurant'], Bar: ['bar', 'cafe'], Idraulici: ['plumber'],
  'Meccanici & Carrozzerie': ['car_repair'], 'Parrucchieri & Barbieri': ['hair_care'],
  'Centri Estetici': ['beauty_salon'], Dentisti: ['dentist'], Palestre: ['gym'],
};
export const searchSchema = z.object({
  query: z.string().trim().min(2).max(100), radius: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(30)]),
  categories: z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(8),
});
export interface PlaceResult {
  id: string; displayName?: { text?: string }; formattedAddress?: string;
  location?: { latitude: number; longitude: number }; primaryType?: string; types?: string[];
  internationalPhoneNumber?: string; websiteUri?: string; googleMapsUri?: string;
  rating?: number; userRatingCount?: number; businessStatus?: string;
}
export function toLead(p: PlaceResult, city: string): Lead | null {
  if (!p.id || !p.displayName?.text || !p.location || p.businessStatus !== 'OPERATIONAL') return null;
  const types = [p.primaryType, ...(p.types ?? [])];
  const category = CATEGORIES.find(c => PLACE_TYPES[c].some(t => types.includes(t)));
  if (!category) return null;
  return { id: p.id, placeId: p.id, name: p.displayName.text, category, city,
    address: p.formattedAddress ?? '', lat: p.location.latitude, lng: p.location.longitude,
    ...(p.internationalPhoneNumber ? { phone: p.internationalPhoneNumber } : {}),
    ...(p.websiteUri ? { website: p.websiteUri } : {}),
    ...(p.googleMapsUri ? { googleMapsUri: p.googleMapsUri } : {}),
    rating: p.rating ?? 0, reviews: p.userRatingCount ?? 0 };
}
