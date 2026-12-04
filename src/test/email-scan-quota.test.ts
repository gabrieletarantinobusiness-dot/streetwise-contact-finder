import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMAIL_LOOKUP_DAILY_LIMIT, emailLookupsToday, recordEmailLookups, remainingEmailLookupsToday } from '@/lib/email-scan-quota';

beforeEach(() => { localStorage.clear(); vi.useRealTimers(); });

describe('300 daily lead email lookups', () => {
  it('allows 300 lead checks per day and never reports negative remaining', () => {
    expect(EMAIL_LOOKUP_DAILY_LIMIT).toBe(300);
    expect(remainingEmailLookupsToday()).toBe(300);
    recordEmailLookups(300);
    expect(emailLookupsToday()).toBe(300);
    expect(remainingEmailLookupsToday()).toBe(0);
    recordEmailLookups(1);
    expect(remainingEmailLookupsToday()).toBe(0);
  });

  it('resets the lead lookup allowance the next day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T09:00:00Z'));
    recordEmailLookups(300);
    vi.setSystemTime(new Date('2026-12-05T09:00:00Z'));
    expect(emailLookupsToday()).toBe(0);
    expect(remainingEmailLookupsToday()).toBe(300);
  });

  it('ignores a corrupted counter', () => {
    localStorage.setItem('leadhunter:email-lookup-quota', 'bad-json');
    expect(remainingEmailLookupsToday()).toBe(300);
  });
});
