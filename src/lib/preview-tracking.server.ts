import { createHmac } from 'node:crypto';

/** Private daily network fingerprint, never store the visitor's address. */
export function previewVisitFingerprint(secret: string, ip: string, id: string, now = new Date()): string {
  if (secret.length < 32 || !ip) throw new Error('Tracking unavailable');
  const hash = createHmac('sha256', secret)
    .update(JSON.stringify([id, ip, now.toISOString().slice(0, 10)]))
    .digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}