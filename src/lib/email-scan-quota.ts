export const EMAIL_LOOKUP_DAILY_LIMIT = 300;
const KEY = 'leadhunter:email-lookup-quota';
const today = () => new Date().toISOString().slice(0, 10);

interface Quota { day: string; checked: number }

function read(): Quota {
  if (typeof window === 'undefined') return { day: today(), checked: 0 };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { day: today(), checked: 0 };
    const q = JSON.parse(raw) as Quota;
    if (typeof q?.checked !== 'number' || typeof q?.day !== 'string' || q.day !== today()) return { day: today(), checked: 0 };
    return q;
  } catch { return { day: today(), checked: 0 }; }
}

export function emailLookupsToday() { return read().checked; }
export function remainingEmailLookupsToday() { return Math.max(0, EMAIL_LOOKUP_DAILY_LIMIT - read().checked); }

export function recordEmailLookups(n: number) {
  const q = read();
  q.checked = Math.max(0, q.checked + Math.max(0, n));
  try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* provider quotas still stop paid overuse */ }
  return remainingEmailLookupsToday();
}
