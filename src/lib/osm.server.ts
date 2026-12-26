import { osmSearchLeads, osmSearchQuery, osmDetails, type OsmElement } from './osm-data';
import { normalizeProvinceName, prioritizeTowns } from './agent-run';
import type { Category } from './leads-data';

const USER_AGENT = 'LeadHunter/1.0 (+https://streetwise-contact-finder.lovable.app)';
// This public instance explicitly permits free commercial use; no provider fallback.
const OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const memory = new Map<string, { expires: number; value: unknown }>();
const pending = new Map<string, Promise<unknown>>();
let geoQueue: Promise<unknown> = Promise.resolve();
let lastGeo = 0;

async function cached<T>(key: string, run: () => Promise<T>): Promise<T> {
  const hit = memory.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const running = pending.get(key); if (running) return running as Promise<T>;
  const promise = run().then(value => {
    if (memory.size >= 100) { const first = memory.keys().next().value; if (first) memory.delete(first); }
    memory.set(key, { value, expires: Date.now() + 86400000 }); return value;
  }).finally(() => pending.delete(key));
  pending.set(key, promise); return promise;
}

async function read<T>(url: string, init?: RequestInit, timeoutMs = 25000): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { 'User-Agent': USER_AGENT, ...init?.headers }, signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw new Error('Il servizio gratuito OpenStreetMap non risponde. Riprova più tardi: nessuna ricerca a pagamento verrà avviata.');
  }
  if (!response.ok) {
    console.error(`OpenStreetMap [${response.status}]: ${(await response.text()).slice(0, 500)}`);
    throw new Error(`OpenStreetMap non disponibile (${response.status}). Riprova più tardi; non verrà usato Google.`);
  }
  return response.json() as Promise<T>;
}

async function overpass<T>(body: string, timeoutMs = 25000): Promise<T> {
  let last: unknown;
  for (const url of OVERPASS) {
    try { return await read<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }, timeoutMs); }
    catch (e) { last = e; console.error(`Overpass failed at ${url}`); }
  }
  throw last;
}

export function geocode(query: string) {
  const cleaned = normalizeProvinceName(query) || query.trim();
  return cached(`geo:${cleaned.toLowerCase()}`, () => {
    const task = geoQueue.then(async () => {
      const wait = 1100 - (Date.now() - lastGeo);
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      lastGeo = Date.now();
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.search = new URLSearchParams({ q: cleaned, format: 'jsonv2', countrycodes: 'it', limit: '1', 'accept-language': 'it' }).toString();
      const rows = await read<{ lat: string; lon: string; display_name: string }[]>(url.href);
      const first = rows[0]; if (!first) throw new Error('Località non trovata in OpenStreetMap. Prova con città e provincia.');
      const center = { lat: Number(first.lat), lng: Number(first.lon) };
      if (!Number.isFinite(center.lat) || !Number.isFinite(center.lng)) throw new Error('Coordinate OpenStreetMap non valide.');
      return { center, city: first.display_name };
    });
    geoQueue = task.catch(() => {}); return task;
  });
}

export async function searchOsm(data: { query: string; radius: number; categories: Category[] }) {
  const geo = await geocode(data.query);
  return cached(`search:${JSON.stringify([geo.center,data.radius,[...data.categories].sort()])}`, async () => {
    const result = await overpass<{ elements: OsmElement[]; remark?: string }>(
      new URLSearchParams({ data: osmSearchQuery(geo.center, data.radius, data.categories) }).toString());
    if (result.remark || !Array.isArray(result.elements)) throw new Error('OpenStreetMap non ha completato la ricerca. Riduci il raggio o seleziona meno categorie.');
    const leads = osmSearchLeads(result.elements, geo.city, geo.center, data.radius, data.categories);
    return { ...geo, leads: leads.slice(0,1500), truncated: leads.length > 1500 };
  });
}

export async function getOsmDetails(id: string) {
  return cached(`details:${id}`, async () => {
    const match = /^osm:(node|way|relation):(\d+)$/.exec(id);
    if (!match?.[1] || !match[2]) throw new Error('Scheda non OpenStreetMap: nessuna richiesta a Google verrà eseguita.');
    const result = await overpass<{ elements: OsmElement[]; remark?: string }>(
      new URLSearchParams({data:`[out:json][timeout:20];${match[1]}(${match[2]});out center tags;`}).toString());
    const element = result.elements?.[0];
    if (result.remark || !element) throw new Error('Scheda OpenStreetMap non disponibile.');
    return osmDetails(element);
  });
}
// Comuni (admin_level 8) of an Italian province / metropolitan city, for the province sweep.
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listProvinceTowns(province: string) {
  const name = normalizeProvinceName(province);
  if (!name) throw new Error('Scrivi il nome di una città o provincia (es. Palermo).');
  return cached(`towns:${name.toLowerCase()}`, async () => {
    const escaped = escapeRegex(name);
    const q = `[out:json][timeout:45];area["boundary"="administrative"]["admin_level"="6"]["name"~"(^|di |del |della |dell'|degli |delle )${escaped}$",i]->.p;rel(area.p)["boundary"="administrative"]["admin_level"="8"];out tags;`;
    const result = await overpass<{ elements: { tags?: { name?: string } }[]; remark?: string }>(new URLSearchParams({ data: q }).toString(), 48000);
    const towns = prioritizeTowns((result.elements ?? []).map(e => e.tags?.name).filter((n): n is string => !!n), name);
    if (!towns.length) throw new Error('Provincia non trovata in OpenStreetMap. Scrivi il nome del capoluogo (es. Palermo).');
    return towns.slice(0, 150);
  });
}
// Email addresses published in the OSM tags of one element (free, cached).
export async function getOsmEmails(id: string): Promise<string[]> {
  return cached(`emails:${id}`, async () => {
    const match = /^osm:(node|way|relation):(\d+)$/.exec(id);
    if (!match?.[1] || !match[2]) return [];
    const result = await overpass<{ elements: { tags?: Record<string, string> }[] }>(
      new URLSearchParams({ data: `[out:json][timeout:20];${match[1]}(${match[2]});out tags;` }).toString());
    const t = result.elements?.[0]?.tags ?? {};
    return [t['contact:email'], t['email']].filter((s): s is string => !!s).flatMap(s => s.split(/[;,]/)).map(s => s.trim());
  });
}
