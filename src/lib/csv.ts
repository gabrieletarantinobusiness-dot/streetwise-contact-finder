// Listing data is public and untrusted: a cell starting with = + - @ (or a tab/return) is run as a
// formula by spreadsheet apps. Such cells get a leading apostrophe so they open as plain text.
// Plain numbers and phone numbers ("+39 091 123") cannot call anything and stay untouched.
const HARMLESS = /^[+-]?[\d\s().,/]*$/;

export function csvCell(v: unknown) {
  const s = String(v ?? "");
  const risky = /^[\s]*[=+\-@\t\r]/.test(s) && !HARMLESS.test(s.trim());
  return `"${(risky ? `'${s}` : s).replace(/"/g, '""')}"`;
}
