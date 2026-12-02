import { useState } from "react";
import { Copy, Download, ImageIcon, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { drawMockup } from "@/lib/mockup";
import type { PreviewData } from "@/lib/site-preview";

const fileName = (n: string) => `mockup-${n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sito"}.png`;

/** Generates a phone mockup image of the site draft, to download, copy or share on WhatsApp. */
export function MockupButton({ data, className = "" }: { data: PreviewData; className?: string }) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const onOpen = async (open: boolean) => {
    if (!open || blob) return;
    try { const b = await drawMockup(data); setBlob(b); setUrl(URL.createObjectURL(b)); }
    catch { toast.error("Mockup non creato, riprova"); }
  };
  const file = () => new File([blob!], fileName(data.n), { type: "image/png" });
  const download = () => { const a = document.createElement("a"); a.href = url!; a.download = fileName(data.n); a.click(); };
  const copy = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob! })]); toast.success("Immagine copiata: incollala nella chat WhatsApp"); }
    catch { toast.error("Copia non supportata qui: usa Scarica o Condividi"); }
  };
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare && blob ? navigator.canShare({ files: [file()] }) : false;
  const share = async () => { try { await navigator.share({ files: [file()], title: data.n }); } catch { /* chiuso */ } };
  return (
    <Dialog onOpenChange={onOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={className}><ImageIcon className="h-4 w-4" />Mockup WhatsApp</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>Mockup per {data.n}</DialogTitle></DialogHeader>
        {url ? <img src={url} alt={`Mockup del sito di ${data.n}`} className="w-full rounded-lg border" /> : <p className="py-16 text-center text-sm text-muted-foreground">Creo l'immagine…</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={!blob} onClick={download}><Download className="h-4 w-4" />Scarica</Button>
          <Button variant="outline" disabled={!blob} onClick={copy}><Copy className="h-4 w-4" />Copia</Button>
          {canShare && <Button variant="whatsapp" className="col-span-2" onClick={share}><Share2 className="h-4 w-4" />Condividi su WhatsApp</Button>}
        </div>
        <p className="text-xs text-muted-foreground">Immagine 1080×1350 in alta risoluzione, pronta da allegare al messaggio.</p>
      </DialogContent>
    </Dialog>
  );
}
