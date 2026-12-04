import type { Category } from './leads-data';

const PREFIX = 'leadhunter:apify-run:';
interface CachedRun { runId: string; datasetId: string; savedAt: number }
const key = (query: string, categories: Category[]) => `${PREFIX}${query.trim().toLowerCase()}|${[...categories].sort().join('|')}`;

export function readApifyRun(query: string, categories: Category[]): { runId: string; datasetId: string } | undefined {
  try {
    const raw = localStorage.getItem(key(query, categories));
    if (!raw) return undefined;
    const value = JSON.parse(raw) as CachedRun;
    if (!/^[a-zA-Z0-9]+$/.test(value.runId) || !/^[a-zA-Z0-9]+$/.test(value.datasetId) || value.savedAt < Date.now() - 86400000) return undefined;
    return { runId: value.runId, datasetId: value.datasetId };
  } catch { return undefined; }
}

export function writeApifyRun(query: string, categories: Category[], run: { runId: string; datasetId: string }) {
  try { localStorage.setItem(key(query, categories), JSON.stringify({ ...run, savedAt: Date.now() } satisfies CachedRun)); } catch { /* server memory cache remains */ }
}
