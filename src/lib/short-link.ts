/** Public preview capabilities use 128 bits of cryptographic randomness. */
export const PUBLIC_ORIGIN = "https://streetwise-contact-finder.lovable.app";
export function newPreviewToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
}
export const isPreviewToken = (value: string) => /^[a-f0-9]{32}$/.test(value);
