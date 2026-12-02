import { Copy, Instagram } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { instagramDmUrl, instagramHandle, instagramPitch } from "@/lib/instagram";
import type { Lead } from "@/lib/leads-data";

/** "Instagram DM": copies the pitch (with preview link) and opens the Direct chat in one tap. */
export function InstagramDmButton({ lead, previewUrl, full = false }: { lead: Lead; previewUrl: string; full?: boolean }) {
  const handle = instagramHandle(lead.instagram);
  if (!handle) return null;
  const pitch = () => instagramPitch(lead, previewUrl);
  const copy = async () => {
    try { await navigator.clipboard.writeText(pitch()); return true; } catch { return false; }
  };
  const open = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copy();
    if (ok) toast.success("Messaggio copiato: incollalo nella chat Instagram");
    else toast.info(pitch(), { duration: 15000 });
  };
  return (
    <div className={`flex gap-1 ${full ? "col-span-2" : ""}`} onClick={(e) => e.stopPropagation()}>
      <Button asChild size="sm" className="flex-1 bg-linear-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white hover:opacity-90">
        <a href={instagramDmUrl(handle)} target="_blank" rel="noreferrer" onClick={open} aria-label={`Instagram DM a @${handle}`}><Instagram className="h-4 w-4" />Instagram DM</a>
      </Button>
      <Button variant="outline" size="sm" aria-label="Copia messaggio Instagram" title="Copia messaggio Instagram" onClick={async () => { if (await copy()) toast.success("Messaggio Instagram copiato"); else toast.error("Copia non riuscita"); }}><Copy className="h-4 w-4" /></Button>
    </div>
  );
}
