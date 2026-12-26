import { z } from 'zod';
import { CATEGORIES, type Category } from './leads-data';

// Italian search terms per category, used by Apify/directory searches.
export const QUERY_TERMS: Record<Category, string> = {
  'Ristoranti & Pizzerie': 'ristoranti e pizzerie', Bar: 'bar e caffetterie', Idraulici: 'idraulici',
  'Meccanici & Carrozzerie': 'meccanici e carrozzerie', 'Parrucchieri & Barbieri': 'parrucchieri e barbieri',
  'Centri Estetici': 'centri estetici', Dentisti: 'dentisti', Nutrizionisti: 'nutrizionisti', Palestre: 'palestre',
};

export const searchSchema = z.object({
  query: z.string().trim().min(2).max(100), radius: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(30)]),
  categories: z.array(z.enum(CATEGORIES as [Category, ...Category[]])).max(CATEGORIES.length),
});
