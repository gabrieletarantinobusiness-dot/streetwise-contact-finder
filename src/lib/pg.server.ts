import { CATEGORIES, type Category, type Lead } from './leads-data';
import { PG_TERMS, parsePgListings, pgToLead, type PgListing } from './pg-data';
import { geocode } from './osm.server';

const UA = 'Mozilla/5.0 (compatible; LeadHunter/1.0; +https://streetwise-contact-finder.lovable.app)';
const pages = new Map<string, { expires: number; value: PgListing[] }>();

let layoutWarned = false;

async function readPage(term: string, city: string, page: number): Promise<PgListing[]> {
  const key = `${term}|${city.toLowerCase()}|${page}`;
  const hit = pages.get(key); if (hit && hit.expires > Date.now()) return hit.value;
  const url = `https://www.paginegialle.it/ricerca/${encodeURIComponent(term)}/${encodeURIComponent(city)}${page > 1 ? `/p-${page}` : ''}`;
  let res: Response;
  try { res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'it-IT' }, signal: AbortSignal.timeout(20000) }); }
  catch { throw new Error('PagineGialle non risponde. Riprova più tardi: nessuna ricerca a pagamento verrà avviata.'); }
  if (res.status === 404) return [];
  if (!res.ok) { console.error(`PagineGialle [${res.status}] ${url}`); throw new Error(`PagineGialle non disponibile (${res.status}). Riprova più tardi.`); }
  const html = await res.text();
  const value = parsePgListings(html);
  if (!value.length && html.length > 10_000 && !html.includes('search-itm')) {
    if (!layoutWarned) {
      layoutWarned = true;
      console.warn(`PagineGialle HTML structure may have changed (or returned a challenge page) at ${url}`);
    }
    throw new Error('PagineGialle ha restituito una pagina non leggibile (possibile cambio layout o blocco temporaneo).');
  }
  if (pages.size >= 300) { const first = pages.keys().next().value; if (first) pages.delete(first); }
  pages.set(key, { value, expires: Date.now() + 86400000 });
  return value;
}

// Free directory search: a few result pages per category, read one at a time.
export async function searchPg(data: { query: string; categories: Category[]; maxPages?: number | undefined }) {
  const town = data.query.trim();
  const geoPromise = geocode(town).catch(() => null);
  const cats = data.categories.length ? data.categories : CATEGORIES;
  const maxPages = Math.min(4, Math.max(1, data.maxPages ?? (data.categories.length ? 4 : 2)));
  const leads = new Map<string, Lead>();
  let failed = 0;
  let lastError: unknown;
  for (const cat of cats) {
    for (let p = 1; p <= maxPages; p++) {
      let rows: PgListing[];
      try { rows = await readPage(PG_TERMS[cat], town, p); }
      catch (e) { failed++; lastError = e; if (!leads.size && failed >= 2) throw e; break; }
      for (const r of rows) if (!leads.has(`pg:${r.slug}`)) leads.set(`pg:${r.slug}`, pgToLead(r, cat, town, { lat: 0, lng: 0 }));
      if (rows.length < 20) break;
      await new Promise(r => setTimeout(r, 400));
    }
  }
  const geo = await geoPromise;
  if (!leads.size && failed > 0 && lastError) throw lastError;
  const center = geo?.center ?? { lat: 0, lng: 0 };
  const mapped = geo
    ? [...leads.values()].map(l => ({ ...l, lat: center.lat, lng: center.lng }))
    : [...leads.values()];
  return { center, city: geo?.city ?? town, leads: mapped, truncated: false, partial: failed > 0 };
}
