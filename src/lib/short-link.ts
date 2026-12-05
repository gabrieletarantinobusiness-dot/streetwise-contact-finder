/** Short public preview links: /p/<code>, where the code is a stable hash of user + lead. */
export const PUBLIC_ORIGIN = "https://streetwise-contact-finder.lovable.app";

function fnv(s: string, seed: number) {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
export function shortCode(userId: string, leadId: string) {
  const k = `${userId}|${leadId}`;
  return (fnv(k, 2166136261).toString(36) + fnv(k, 33554467).toString(36)).slice(0, 12);
}
