import type { Category, Lead } from "./leads-data";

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
}

const KEY = "leadhunter:lastSearch";

export function saveSnapshot(s: Omit<SearchSnapshot, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: new Date().toISOString() }));
  } catch { /* storage full or unavailable: the search just won't persist */ }
}

export function loadSnapshot(): SearchSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SearchSnapshot;
    if (!Array.isArray(s.leads) || !s.center || typeof s.query !== "string") return null;
    return s;
  } catch {
    return null;
  }
}

export function clearSnapshot() {
  try {
    localStorage.removeItem(KEY);
  } catch { /* ignore */ }
}
