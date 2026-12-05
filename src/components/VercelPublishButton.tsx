import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, LoaderCircle, RefreshCw, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSearchAuth } from "@/components/AuthProvider";
import { crm, flushCrmLead, type CrmLead } from "@/lib/crm-store";
import { getVercelPublication, publishLeadOnVercel } from "@/lib/vercel.functions";
import { activePublication, vercelSiteUrl } from "@/lib/vercel";

export function VercelPublishButton({ lead, className = "" }: { lead: CrmLead; className?: string }) {
  const { user } = useSearchAuth();
  const publish = useServerFn(publishLeadOnVercel);
  const read = useServerFn(getVercelPublication);
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const queryKey = ["vercel-publication", user?.id, lead.id];
  const status = useQuery({
    queryKey, enabled: !!user,
    queryFn: () => read({ data: { leadId: lead.id } }),
    refetchInterval: (query) => query.state.data && activePublication(query.state.data.state) ? 5_000 : false,
    staleTime: 15_000, retry: 1,
  });
  const publication = status.data ?? lead.vercel;
  const working = busy || (!!publication && activePublication(publication.state));
  const url = vercelSiteUrl(publication?.published_url);
  useEffect(() => {
    if (status.data && JSON.stringify(status.data) !== JSON.stringify(lead.vercel)) crm.update(lead.id, { vercel: status.data });
  }, [status.data, lead.id, lead.vercel]);

  const run = async () => {
    if (!user || working) return;
    if (!window.confirm(`${url ? "Aggiornare" : "Pubblicare"} il sito di ${lead.name} su Vercel? Sarà un sito pubblico e autonomo. Rimuoverlo dal CRM non lo elimina da Vercel. Si applicano i limiti e le condizioni del tuo piano Vercel.`)) return;
    setBusy(true);
    try {
      await flushCrmLead(lead.id);
      const next = await publish({ data: { leadId: lead.id } });
      crm.update(lead.id, { vercel: next });
      client.setQueryData(queryKey, next);
      toast.success(next.state === "READY" ? "Sito pubblicato su Vercel" : "File inviati: Vercel sta preparando il sito");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pubblicazione non riuscita");
      void client.invalidateQueries({ queryKey });
    } finally { setBusy(false); }
  };
  return (
    <div className={`min-w-0 space-y-2 ${className}`} onClick={event => event.stopPropagation()}>
      <Button variant="outline" size="sm" className="h-auto min-h-9 w-full whitespace-normal py-2" disabled={!user || working} onClick={() => { void run(); }}>
        {working ? <LoaderCircle className="animate-spin" /> : url ? <RefreshCw /> : <UploadCloud />}
        {busy ? "Invio file a Vercel…" : working ? "Pubblicazione in corso…" : url ? "Aggiorna su Vercel" : "Pubblica su Vercel"}
      </Button>
      {publication && <p role="status" className={`break-words text-xs ${publication.state === "ERROR" ? "text-destructive" : "text-muted-foreground"}`}>
        {publication.state === "READY" ? "Pubblicato su Vercel" : publication.state === "ERROR" || publication.state === "CANCELED" ? publication.error_message ?? "Pubblicazione interrotta: puoi riprovare." : publication.state === "UPLOADING" ? "Caricamento foto, video e sito…" : "Vercel sta preparando il sito…"}
      </p>}
      {status.error && <Button variant="ghost" size="sm" className="h-auto whitespace-normal text-destructive" onClick={() => { void status.refetch(); }}><RefreshCw />Stato non disponibile · Riprova</Button>}
      {url && <>
        <Button asChild variant="outline" size="sm" className="h-auto min-h-9 w-full whitespace-normal py-2"><a href={url} target="_blank" rel="noreferrer"><ExternalLink />Apri sito Vercel</a></Button>
        <label className="grid gap-1 text-xs text-muted-foreground">Link per email e messaggi
          <select aria-label={`Link da inviare per ${lead.name}`} value={lead.outreachLinkType ?? "preview"} onChange={event => crm.update(lead.id, { outreachLinkType: event.target.value === "vercel" ? "vercel" : "preview" })} className="h-9 w-full rounded-md border bg-background px-2 text-foreground">
            <option value="preview">Anteprima · link breve</option><option value="vercel">Sito pubblicato su Vercel</option>
          </select>
        </label>
      </>}
    </div>
  );
}