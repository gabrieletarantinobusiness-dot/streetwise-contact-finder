import type { Lead } from "./leads-data";

// A website check costs a paid web lookup, so its result is remembered
// permanently: the same business is never searched twice, even across separate
// searches or after a page reload.
const KEY = "leadhunter-sitecheck-v1";

type Entry = { w?: string; c: "found" | "none" };
type Store = Record<string, Entry>;

// Lookup budgets: every entry below is a paid web search, so a run never
// spends more than these.
export const SITE_CHECK_MAX = 25;
export const CONTACT_RUN_MAX = 25;

function read(): Store {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Store;
  } catch {
    return {};
  }
}

function write(store: Store) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage blocked or full: the check simply is not remembered */
  }
}

// Fill in results verified earlier, without spending a single lookup.
export function applySiteCache(leads: Lead[]): Lead[] {
  const store = read();
  return leads.map((l) => {
    if (l.website || l.websiteCheck) return l;
    const e = store[l.id];
    if (!e) return l;
    return e.c === "found" && e.w ? { ...l, website: e.w, websiteCheck: "found" as const } : { ...l, websiteCheck: "none" as const };
  });
}

export function rememberSiteCheck(id: string, website: string | null | undefined) {
  const store = read();
  store[id] = website ? { w: website, c: "found" } : { c: "none" };
  write(store);
}

// Businesses that still need a check: no website on the Google listing and no
// result remembered from a previous run.
export function pendingSiteChecks(leads: Lead[]): Lead[] {
  const store = read();
  return leads.filter((l) => !l.website && !l.websiteCheck && !store[l.id]);
}
