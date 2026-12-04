import type { Lead } from "./leads-data";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const phoneKey = (p?: string) => { const d = (p ?? "").replace(/\D/g, "").replace(/^39(?=\d{9,10}$)/, ""); return d.length >= 8 ? d : ""; };

/** Merge leads from PagineGialle and OpenStreetMap: same phone or same name in the same town = same business. Existing data wins, gaps are filled. */
export function mergeLeads(base: Lead[], incoming: Lead[]): Lead[] {
  const out = [...base];
  const byKey = new Map<string, number>();
  const keys = (l: Lead) => [phoneKey(l.phone), `${norm(l.name)}|${norm(l.city.split(",")[0] ?? "")}`].filter((k) => k && !k.startsWith("|"));
  out.forEach((l, i) => keys(l).forEach((k) => byKey.set(k, i)));
  for (const l of incoming) {
    const ks = keys(l);
    const hit = ks.map((k) => byKey.get(k)).find((i) => i !== undefined);
    if (hit !== undefined) {
      const cur = out[hit]!;
      const filled: Lead = { ...l, ...cur };
      if (!cur.website && l.website) filled.website = l.website;
      if (!cur.phone && l.phone) filled.phone = l.phone;
      if (!cur.whatsapp && l.whatsapp) filled.whatsapp = l.whatsapp;
      if (cur.source === "pg" && l.source === "osm") { filled.lat = l.lat; filled.lng = l.lng; if (l.osmId) filled.osmId = l.osmId; }
      out[hit] = filled;
      keys(filled).forEach((k) => byKey.set(k, hit));
    } else {
      out.push(l); ks.forEach((k) => byKey.set(k, out.length - 1));
    }
  }
  return out;
}
