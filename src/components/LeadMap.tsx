import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { mapsUrl, type Lead } from "@/lib/leads-data";

export default function LeadMap({ leads, center }: { leads: Lead[]; center: { lat: number; lng: number } }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current).setView([center.lat, center.lng], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !layer.current) return;
    const currentLayer = layer.current;
    currentLayer.clearLayers();
    leads.forEach((l) => {
      const icon = L.divIcon({
        className: "",
        html: `<div class="lead-pin ${l.website ? "has-site" : "no-site"}"></div>`,
        iconSize: [18, 18],
      });
      const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
      L.marker([l.lat, l.lng], { icon })
        .bindPopup(
          `<strong>${esc(l.name)}</strong><br/>${esc(l.category)}<br/>${esc(l.address)}<br/>${l.source === 'osm' ? 'OpenStreetMap' : l.source === 'pg' ? 'PagineGialle' : l.source === 'apify' ? 'Google Maps · Apify' : 'Dati salvati'}<br/>${
            l.website ? "Ha già un sito" : "<b>Sito non indicato</b>"
          }${l.phone ? `<br/><a href="tel:${l.phone.replace(/[^\d+]/g, "")}">${esc(l.phone)}</a>` : ""}`,
        )
        .on("click", () => window.open(mapsUrl(l), "_blank", "noopener,noreferrer"))
        .addTo(currentLayer);
    });
    map.current.setView([center.lat, center.lng], 12);
  }, [leads, center.lat, center.lng]);

  return <div ref={el} className="h-[60vh] min-h-[380px] w-full overflow-hidden rounded-xl border shadow-card" />;
}
