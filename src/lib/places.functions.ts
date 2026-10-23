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
    // Grid search: Google caps Text Search at 60 results per query, so a large
    // radius is split into overlapping zones (9 for 15/30 km, 5 for 10 km) and
    // each zone is searched separately, then deduplicated by place id.
    const zoneCount = data.radius >= 15 ? 9 : data.radius >= 10 ? 5 : 1;
    const maxPages = categories.length > 4 ? 1 : 2; // bound total calls when many categories are selected
    const latDeg = data.radius / 222; // half-radius offset in degrees
    const lngDeg = data.radius / (222 * Math.cos((geoCenter.lat * Math.PI) / 180));
    const offsets: [number, number][] =
      zoneCount === 1 ? [[0, 0]]
      : zoneCount === 5
        ? [[0, 0], [latDeg, 0], [-latDeg, 0], [0, lngDeg], [0, -lngDeg]]
        : [[0, 0], [latDeg, 0], [-latDeg, 0], [0, lngDeg], [0, -lngDeg],
           [latDeg, lngDeg], [latDeg, -lngDeg], [-latDeg, lngDeg], [-latDeg, -lngDeg]];
    const zoneRadius = (zoneCount === 1 ? data.radius : data.radius * 0.75) * 1000;
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.types,places.businessStatus,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount,nextPageToken';
    async function searchZone(category: (typeof categories)[number], zoneCenter: { lat: number; lng: number }) {
      const places: PlaceResult[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < maxPages; page++) {
        if (pageToken) await new Promise(r => setTimeout(r, 2000)); // Google requires a short delay before a page token becomes valid
        const body: Record<string, unknown> = { textQuery: `${QUERY_TERMS[category]} a ${city}`, pageSize: 20, languageCode: 'it',
          locationBias: { circle: { center: { latitude: zoneCenter.lat, longitude: zoneCenter.lng }, radius: zoneRadius } } };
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
    const tasks = categories.flatMap(category =>
      offsets.map(([dLat, dLng]) => searchZone(category, { lat: geoCenter.lat + dLat, lng: geoCenter.lng + dLng })));
    const payloads = await Promise.all(tasks);
    const leads: Lead[] = payloads.flatMap(places => places)
      .map((p: PlaceResult) => toLead(p, city)).filter((l: Lead | null): l is Lead => l !== null);
    return { leads: [...new Map(leads.map(l => [l.id, l])).values()], center, city };
  });
