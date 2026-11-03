import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMAIL_DAILY_LIMIT } from "@/lib/email-message";
import { emailsSentToday, recordEmailsSent, remainingEmailsToday } from "@/lib/email-quota";

beforeEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe("daily email quota", () => {
  it("counts sent emails and lowers what is left today", () => {
    expect(remainingEmailsToday()).toBe(EMAIL_DAILY_LIMIT);
    recordEmailsSent(3);
    expect(emailsSentToday()).toBe(3);
    expect(remainingEmailsToday()).toBe(EMAIL_DAILY_LIMIT - 3);
  });

  it("starts over the next day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-01T09:00:00Z"));
    recordEmailsSent(5);
    expect(emailsSentToday()).toBe(5);
    vi.setSystemTime(new Date("2026-03-02T09:00:00Z"));
    expect(emailsSentToday()).toBe(0);
    expect(remainingEmailsToday()).toBe(EMAIL_DAILY_LIMIT);
    vi.useRealTimers();
  });

  it("never reports fewer than zero emails left", () => {
    recordEmailsSent(EMAIL_DAILY_LIMIT + 10);
    expect(remainingEmailsToday()).toBe(0);
  });

  it("ignores a corrupted counter instead of blocking sends", () => {
    localStorage.setItem("leadhunter:email-quota", "not-json");
    expect(remainingEmailsToday()).toBe(EMAIL_DAILY_LIMIT);
  });
});
