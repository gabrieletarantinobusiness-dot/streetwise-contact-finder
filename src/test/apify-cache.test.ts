import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readApifyRun, requireOwnApifyRun, writeApifyRun } from '@/lib/apify-cache';

const run = { runId: 'Run123', datasetId: 'Dataset123' };

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-04T12:00:00Z')); });
afterEach(() => vi.useRealTimers());

describe('Apify 24-hour run reuse', () => {
  it('reuses the same run instead of starting another charged actor', () => {
    writeApifyRun('Palermo', ['Bar'], run);
    expect(readApifyRun('palermo', ['Bar'])).toEqual(run);
  });

  it('expires cached runs after 24 hours', () => {
    writeApifyRun('Palermo', [], run);
    vi.advanceTimersByTime(25 * 60 * 60 * 1000);
    expect(readApifyRun('Palermo', [])).toBeUndefined();
  });

  it('ignores run ids cached before runs were tied to an account', () => {
    localStorage.setItem('leadhunter:apify-run:palermo|Bar', JSON.stringify({ ...run, savedAt: Date.now() }));
    expect(readApifyRun('Palermo', ['Bar'])).toBeUndefined();
  });
});

describe('Apify results belong to the account that started the search', () => {
  it('refuses a run that is not saved for the signed-in account', () => {
    expect(() => requireOwnApifyRun(null)).toThrow('non appartiene al tuo account');
  });

  it('returns the saved run of the signed-in account', () => {
    expect(requireOwnApifyRun({ run_id: 'Run123', dataset_id: 'Dataset123' })).toEqual({ run_id: 'Run123', dataset_id: 'Dataset123' });
  });
});
