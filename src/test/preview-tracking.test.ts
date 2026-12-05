import { expect, it } from 'vitest';
import { previewVisitFingerprint } from '@/lib/preview-tracking.server';

const secret = 'test-only-key-not-used-by-the-app-000000000000000000';
const day = new Date('2026-12-05T15:00:00Z');

it('deduplicates one network and preview per day independently of browser visit identifiers', () => {
  const first = previewVisitFingerprint(secret, '192.0.2.1', 'abc123', day);
  expect(previewVisitFingerprint(secret, '192.0.2.1', 'abc123', new Date('2026-12-05T23:59:59Z'))).toBe(first);
  expect(first).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-8[a-f0-9]{3}-[a-f0-9]{12}$/);
});

it('separates other networks, previews and UTC days', () => {
  const first = previewVisitFingerprint(secret, '192.0.2.1', 'abc123', day);
  expect(previewVisitFingerprint(secret, '192.0.2.2', 'abc123', day)).not.toBe(first);
  expect(previewVisitFingerprint(secret, '192.0.2.1', 'other123', day)).not.toBe(first);
  expect(previewVisitFingerprint(secret, '192.0.2.1', 'abc123', new Date('2026-12-06T00:00:00Z'))).not.toBe(first);
});

it('fails closed without a signing key or visitor address', () => {
  expect(() => previewVisitFingerprint('', '192.0.2.1', 'abc123', day)).toThrow();
  expect(() => previewVisitFingerprint(secret, '', 'abc123', day)).toThrow();
});