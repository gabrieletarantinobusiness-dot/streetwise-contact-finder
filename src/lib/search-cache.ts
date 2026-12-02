import { CATEGORIES, type Category, type Lead } from "./leads-data";

export interface SearchFilters {
  noSite: boolean;
  phoneOnly: boolean;
  mobileOnly?: boolean;
  minReviews: string;
  sort: "distance" | "reviews" | "score";
  view: "list" | "map";
}

export function validSearchRadius(value: unknown, fallback = "15"): string {
  const radius = String(value);
  return ["5", "10", "15", "30"].includes(radius) ? radius : fallback;
}

// The last search is kept in the browser so closing the tab never loses the
// results. Google Places data is free to re-fetch, but re-running a search
// also loses the Firecrawl verifications already paid for, so we keep it all.
export interface SearchSnapshot {
  query: string;
  radius: string;
  cats: Category[];
  city: string;
  center: { lat: number; lng: number };
  searchRadius: number;
  leads: Lead[];
  savedAt: string;
  userId?: string;
  filters?: SearchFilters;
}

const KEY = "leadhunter:lastSearch";

export function saveSnapshot(s: Omit<SearchSnapshot, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: new Date().toISOString() }));
  } catch { /* storage full or unavailable: the search just won't persist */ }
}

export function loadSnapshot(userId?: string): SearchSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SearchSnapshot;
    if (!Array.isArray(s.leads) || !s.center || typeof s.query !== "string") return null;
    if (userId && s.userId && s.userId !== userId) return null;
    if (!Number.isFinite(s.center.lat) || !Number.isFinite(s.center.lng)) return null;
    const searchRadius = Number(validSearchRadius(s.searchRadius));
    const filters: SearchFilters = {
      noSite: s.filters?.noSite !== false,
      phoneOnly: s.filters?.phoneOnly === true,
      ...(s.filters?.mobileOnly === true ? { mobileOnly: true } : {}),
      minReviews: ["0", "10", "25", "50"].includes(s.filters?.minReviews ?? "") ? String(s.filters?.minReviews) : "0",
      sort: s.filters?.sort === "distance" || s.filters?.sort === "reviews" ? s.filters.sort : "score",
      view: s.filters?.view === "map" ? "map" : "list",
    };
    return { ...s, radius: validSearchRadius(s.radius, String(searchRadius)), searchRadius,
      cats: Array.isArray(s.cats) ? s.cats.filter((c) => CATEGORIES.includes(c)) : [], filters };
  } catch {
    return null;
  }
}

export function clearSnapshot() {
  try {
    localStorage.removeItem(KEY);
  } catch { /* ignore */ }
}
