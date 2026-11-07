import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Downloads the lead's preview as a standalone Vite project ZIP, ready to import into Lovable (+ → Import project). */
export function ExportZipButton({ name, encoded, className, size = "sm" }: { name: string; encoded: string; className?: string; size?: "sm" | "default" | "lg" }) {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { buildSiteZip, downloadBlob } = await import("@/lib/site-export");
      const { blob, filename } = await buildSiteZip(name, encoded);
      downloadBlob(blob, filename);
      toast.success("Progetto scaricato: caricalo su Lovable con + → Import project");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Esportazione non riuscita");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" size={size} className={className} disabled={busy} onClick={onClick}>
      <Download className={`h-4 w-4 ${busy ? "animate-bounce" : ""}`} />
      {busy ? "Preparo lo ZIP…" : "Esporta progetto (ZIP)"}
    </Button>
  );
}
