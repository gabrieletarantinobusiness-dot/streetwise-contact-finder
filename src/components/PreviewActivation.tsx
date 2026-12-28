import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACTIVATION_WHATSAPP, activationWhatsAppUrl } from "@/lib/preview-activation";

export function PreviewActivation({ name, phone = ACTIVATION_WHATSAPP }: { name: string; phone?: string }) {
  const url = activationWhatsAppUrl(phone, name);
  return (
    <aside aria-label="Attivazione del sito" className="relative z-10 border-y bg-background/95 px-5 py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 pv-sm:flex-row pv-sm:items-center pv-sm:justify-between">
        <div className="min-w-0">
          <p className="hyphens-none text-xs text-muted-foreground">Bozza preparata da Gabriele Tarantino</p>
          <p className="mt-1 text-sm font-medium hyphens-none">Vuoi mettere online questo sito?</p>
        </div>
        {url ? (
          <Button asChild variant="whatsapp" className="w-full shrink-0 pv-sm:w-auto">
            <a href={url} target="_blank" rel="noopener noreferrer"><MessageCircle />Richiedi attivazione</a>
          </Button>
        ) : (
          <Button disabled variant="whatsapp" className="w-full shrink-0 pv-sm:w-auto" title="Numero WhatsApp in attesa di configurazione">
            <MessageCircle />Richiedi attivazione
          </Button>
        )}
      </div>
    </aside>
  );
}