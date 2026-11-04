import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { PlaceDetails } from './leads-data';

const GATEWAY = 'https://connector-gateway.lovable.dev/google_maps';
const MAX_PHOTOS = 6;

/** Real photos, hours, description and reviews of one business from Google Maps. Called only from an explicit click; the result is cached on the lead. */
export const fetchPlaceDetails = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ placeId: z.string().regex(/^[A-Za-z0-9_-]{10,300}$/) }).parse(input))
  .handler(async ({ data }): Promise<PlaceDetails> => {
    const key = process.env['GOOGLE_MAPS_API_KEY'];
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!key || !apiKey) throw new Error('Collegamento Google Maps non disponibile.');
    const headers = { Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': key };
    const res = await fetch(`${GATEWAY}/places/v1/places/${data.placeId}?languageCode=it`, {
      headers: { ...headers, 'X-Goog-FieldMask': 'photos,regularOpeningHours.weekdayDescriptions,editorialSummary,reviews,priceLevel' },
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Google Maps details [${res.status}]: ${body}`);
      throw new Error(`Google Maps [${res.status}]: impossibile leggere la scheda.`);
    }
    const p = await res.json() as {
      photos?: { name: string }[]; regularOpeningHours?: { weekdayDescriptions?: string[] };
      editorialSummary?: { text?: string };
      reviews?: { rating?: number; text?: { text?: string }; originalText?: { text?: string }; authorAttribution?: { displayName?: string } }[];
    };
    const photos = (await Promise.all((p.photos ?? []).slice(0, MAX_PHOTOS).map(async (ph) => {
      const r = await fetch(`${GATEWAY}/places/v1/${ph.name}/media?maxWidthPx=1600&skipHttpRedirect=true`, { headers });
      if (!r.ok) return null;
      const j = await r.json() as { photoUri?: string };
      return j.photoUri ?? null;
    }))).filter((u): u is string => !!u);
    const reviews = (p.reviews ?? [])
      .map((r) => ({ a: r.authorAttribution?.displayName ?? 'Cliente Google', r: r.rating ?? 5, t: (r.text?.text ?? r.originalText?.text ?? '').trim() }))
      .filter((r) => r.t.length > 20 && r.r >= 4)
      .slice(0, 4)
      .map((r) => ({ ...r, t: r.t.length > 220 ? `${r.t.slice(0, 217)}…` : r.t }));
    return {
      photos,
      ...(p.regularOpeningHours?.weekdayDescriptions?.length ? { hours: p.regularOpeningHours.weekdayDescriptions } : {}),
      ...(p.editorialSummary?.text ? { summary: p.editorialSummary.text } : {}),
      reviews,
      fetchedAt: new Date().toISOString(),
    };
  });
