import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Downloads the lead's preview as a standalone Vite project ZIP, ready to import into Lovable (+ → Import project). */
export function ExportZipButton({ name, encoded, className, size = "sm" }: { name: string; encoded: string; className?: string; size?: "sm" | "default" | "lg" }) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<{ blob: Blob; filename: string; encoded: string } | null>(null);
  const onClick = async () => {
    if (busy) return;
    if (ready?.encoded === encoded) {
      const { downloadBlob } = await import("@/lib/site-export");
      downloadBlob(ready.blob, ready.filename);
      toast.success("ZIP scaricato");
      return;
    }
    setBusy(true);
    try {
      const { buildSiteZip, downloadBlob } = await import("@/lib/site-export");
      const { blob, filename } = await buildSiteZip(name, encoded);
      setReady({ blob, filename, encoded });
      if (matchMedia("(pointer: coarse)").matches) {
        toast.success("ZIP pronto: premi Scarica ZIP");
        return;
      }
      downloadBlob(blob, filename);
      toast.success("ZIP del sito scaricato");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Esportazione non riuscita");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" size={size} className={className} disabled={busy} onClick={onClick}>
      <Download className={`h-4 w-4 ${busy ? "animate-bounce" : ""}`} />
      {busy ? "Preparo lo ZIP…" : ready?.encoded === encoded ? "Scarica ZIP" : "Esporta progetto (ZIP)"}
    </Button>
  );
}
