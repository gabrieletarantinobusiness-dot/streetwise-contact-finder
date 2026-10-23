import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { CATEGORIES, type Lead } from './leads-data';
import { PLACE_TYPES, QUERY_TERMS, searchSchema, toLead, type PlaceResult } from './places-data';

export const searchPlaces = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => searchSchema.parse(input))
  .handler(async ({ data }) => {
    const key = process.env['GOOGLE_MAPS_API_KEY'];
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!key || !apiKey) throw new Error('Collegamento Google Maps non disponibile.');
    const gateway = 'https://connector-gateway.lovable.dev/google_maps';
    const headers = { Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': key, 'Content-Type': 'application/json' };
    async function read(response: Response) {
      if (!response.ok) {
        const body = await response.text();
        console.error(`Google Maps [${response.status}]: ${body}`);
        if (response.status === 403) {
          let reason = '';
          try { reason = JSON.parse(body)?.error?.details?.find((d: { reason?: string }) => d.reason)?.reason ?? ''; } catch { /* keep fallback */ }
          const message = reason === 'API_KEY_HTTP_REFERRER_BLOCKED'
            ? 'Google Maps server key is referrer-restricted. In Google Cloud Console, set its application restrictions to None or IP addresses.'
            : reason === 'API_KEY_SERVICE_BLOCKED'
              ? 'Google Maps server key does not allow this API. Add Geocoding API and Places API (New) to its allowed APIs in Google Cloud Console.'
              : 'Google Maps ha negato la richiesta. Controlla autorizzazioni e restrizioni della connessione.';
          throw new Error(`${message} [403]: ${body}`);
        }
        throw new Error(`Google Maps [${response.status}]: ${body}`);
      }
      return response.json();
    }
    const geo = await read(await fetch(`${gateway}/maps/api/geocode/json?address=${encodeURIComponent(data.query)}&components=country:IT&language=it`, { headers }));
    if (geo.status === 'ZERO_RESULTS') throw new Error('Località non trovata in Italia.');
    if (geo.status !== 'OK') throw new Error(`Google Maps: ${geo.status} ${geo.error_message ?? ''}`);
    const result = geo.results?.[0];
    const center = result?.geometry?.location as { lat: number; lng: number } | undefined;
    if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) throw new Error('Coordinate della località non disponibili.');
    const geoCenter = center;
    const city = result.formatted_address as string;
    const categories = data.categories.length ? data.categories : CATEGORIES;
    // Text Search paginates (20 per page, up to 3 pages per category), unlike Nearby
    // Search which caps at 20 total — this is what makes "all restaurants in 30 km" possible.
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.types,places.businessStatus,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount,nextPageToken';
    async function searchCategory(category: (typeof categories)[number]) {
      const places: PlaceResult[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < 3; page++) {
        if (pageToken) await new Promise(r => setTimeout(r, 2000)); // Google requires a short delay before a page token becomes valid
        const body: Record<string, unknown> = { textQuery: `${QUERY_TERMS[category]} a ${city}`, pageSize: 20, languageCode: 'it',
          locationBias: { circle: { center: { latitude: geoCenter.lat, longitude: geoCenter.lng }, radius: data.radius * 1000 } } };
        if (pageToken) body['pageToken'] = pageToken;
        const payload = await read(await fetch(`${gateway}/places/v1/places:searchText`, {
          method: 'POST', headers: { ...headers, 'X-Goog-FieldMask': fieldMask }, body: JSON.stringify(body),
        }));
        places.push(...((payload.places ?? []) as PlaceResult[]));
        pageToken = payload.nextPageToken as string | undefined;
        if (!pageToken) break;
      }
      return places;
    }
    const payloads = await Promise.all(categories.map(searchCategory));
    const leads: Lead[] = payloads.flatMap(places => places)
      .map((p: PlaceResult) => toLead(p, city)).filter((l: Lead | null): l is Lead => l !== null);
    return { leads: [...new Map(leads.map(l => [l.id, l])).values()], center, city };
  });
