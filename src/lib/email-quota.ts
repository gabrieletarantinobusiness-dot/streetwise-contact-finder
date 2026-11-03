import { EMAIL_DAILY_LIMIT } from "./email-message";

const KEY = "leadhunter:email-quota";
const today = () => new Date().toISOString().slice(0, 10);

interface Quota { day: string; sent: number }

function read(): Quota {
  if (typeof window === "undefined") return { day: today(), sent: 0 };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { day: today(), sent: 0 };
    const q = JSON.parse(raw) as Quota;
    if (typeof q?.sent !== "number" || typeof q?.day !== "string" || q.day !== today()) return { day: today(), sent: 0 };
    return q;
  } catch {
    return { day: today(), sent: 0 };
  }
}

function write(q: Quota) {
  try {
    localStorage.setItem(KEY, JSON.stringify(q));
  } catch {
    /* storage full or blocked: the Brevo side still enforces the real limit */
  }
}

export function emailsSentToday() {
  return read().sent;
}

export function remainingEmailsToday() {
  return Math.max(0, EMAIL_DAILY_LIMIT - read().sent);
}

/** Records `n` sent emails and returns how many are left today. */
export function recordEmailsSent(n: number) {
  const q = read();
  q.sent += Math.max(0, n);
  write(q);
  return Math.max(0, EMAIL_DAILY_LIMIT - q.sent);
}
