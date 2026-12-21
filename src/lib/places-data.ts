import { z } from 'zod';
import { CATEGORIES, type Category, type Lead } from './leads-data';
// Matched against the place's PRIMARY type only, so secondary tags don't misclassify businesses.
export const PLACE_TYPES: Record<Category, string[]> = {
  'Ristoranti & Pizzerie': ['restaurant', 'pizza_restaurant', 'italian_restaurant', 'seafood_restaurant', 'fast_food_restaurant', 'sushi_restaurant', 'chinese_restaurant', 'japanese_restaurant', 'mediterranean_restaurant', 'steak_house', 'hamburger_restaurant', 'vegetarian_restaurant', 'meal_takeaway'],
  Bar: ['bar', 'cafe', 'coffee_shop', 'wine_bar', 'pub'], Idraulici: ['plumber'],
  'Meccanici & Carrozzerie': ['car_repair'], 'Parrucchieri & Barbieri': ['hair_care', 'hair_salon', 'barber_shop'],
  'Centri Estetici': ['beauty_salon', 'nail_salon', 'spa'], Dentisti: ['dentist', 'dental_clinic'], Nutrizionisti: ['nutritionist', 'dietitian'], Palestre: ['gym', 'fitness_center'],
};
// Italian search terms per category, used by Text Search which paginates beyond the 20-result cap of Nearby Search.
export const QUERY_TERMS: Record<Category, string> = {
  'Ristoranti & Pizzerie': 'ristoranti e pizzerie', Bar: 'bar e caffetterie', Idraulici: 'idraulici',
  'Meccanici & Carrozzerie': 'meccanici e carrozzerie', 'Parrucchieri & Barbieri': 'parrucchieri e barbieri',
  'Centri Estetici': 'centri estetici', Dentisti: 'dentisti', Nutrizionisti: 'nutrizionisti', Palestre: 'palestre',
};
export const searchSchema = z.object({
  query: z.string().trim().min(2).max(100), radius: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(30)]),
  categories: z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(CATEGORIES.length),
});
export interface PlaceResult {
  id: string; displayName?: { text?: string }; formattedAddress?: string;
  location?: { latitude: number; longitude: number }; primaryType?: string; types?: string[];
  internationalPhoneNumber?: string; websiteUri?: string; googleMapsUri?: string;
  rating?: number; userRatingCount?: number; businessStatus?: string;
}
export function toLead(p: PlaceResult, city: string): Lead | null {
  // businessStatus is often omitted; only drop places explicitly marked as closed.
  if (!p.id || !p.displayName?.text || !p.location) return null;
  if (p.businessStatus && p.businessStatus !== 'OPERATIONAL') return null;
  const primary = p.primaryType;
  const category = primary ? CATEGORIES.find(c => PLACE_TYPES[c].includes(primary)) : undefined;
  if (!category) return null;
  return { id: p.id, placeId: p.id, name: p.displayName.text, category, city,
    address: p.formattedAddress ?? '', lat: p.location.latitude, lng: p.location.longitude,
    ...(p.internationalPhoneNumber ? { phone: p.internationalPhoneNumber } : {}),
    ...(p.websiteUri ? { website: p.websiteUri } : {}),
    ...(p.googleMapsUri ? { googleMapsUri: p.googleMapsUri } : {}),
    rating: p.rating ?? 0, reviews: p.userRatingCount ?? 0 };
}
