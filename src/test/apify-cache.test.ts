import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readApifyRun, writeApifyRun } from '@/lib/apify-cache';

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
});
