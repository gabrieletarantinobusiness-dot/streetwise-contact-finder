import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Download, Globe, Copy, ExternalLink, Pencil, MessageCircle, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { crm, exportCsv, STAGES, useCrm, type CrmLead, type Stage } from "@/lib/crm-store";
import { mapsUrl, whatsappFollowUpUrl, whatsappUrl } from "@/lib/leads-data";
import { encodePreview, previewFromLead } from '@/lib/site-preview';
import { ContactDiscovery } from '@/components/ContactDiscovery';

export const Route = createFileRoute("/crm")({
  head: () => ({
    meta: [
      { title: "CRM Pipeline — LeadHunter" },
      { name: "description", content: "Pipeline Kanban per seguire le trattative con le attività contattate." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "CRM Pipeline — LeadHunter" },
      { property: "og:description", content: "Gestisci lead, note, follow-up e valore delle trattative." },
    ],
  }),
  component: CrmPage,
});

const euro = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

function CrmPage() {
  const leads = useCrm();
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const open = leads.find((l) => l.id === openId) ?? null;
  const won = leads.filter((l) => l.stage === "won").reduce((s, l) => s + (l.value ?? 0), 0);
  const pipeline = leads.filter((l) => l.stage !== "lost" && l.stage !== "won").reduce((s, l) => s + (l.value ?? 0), 0);

  const move = (id: string, stage: Stage) => {
    crm.update(id, { stage });
    if (stage === "won") toast.success("Sito venduto! 🎉");
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Pipeline di vendita</h1>
          <p className="text-sm text-muted-foreground">
            {leads.length} lead · in trattativa {euro(pipeline)} · venduto <span className="font-semibold text-success">{euro(won)}</span>
          </p>
        </div>
        <Button variant="outline" disabled={!leads.length} onClick={() => { exportCsv(leads); toast.success("CSV scaricato"); }}>
          <Download className="h-4 w-4" />Esporta CSV
        </Button>
      </div>

      {leads.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed p-12 text-center">
          <p className="text-muted-foreground">Nessun lead salvato ancora.</p>
          <Button asChild className="mt-4"><Link to="/">Vai al Lead Finder</Link></Button>
        </div>
      ) : (
        <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-4">
          {STAGES.map((s) => {
            const col = leads.filter((l) => l.stage === s.id);
            return (
              <section
                key={s.id}
                onDragOver={(e) => { e.preventDefault(); setDragOver(s.id); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => { e.preventDefault(); setDragOver(null); move(e.dataTransfer.getData("id"), s.id); }}
                className={`flex w-[82vw] max-w-xs shrink-0 snap-start flex-col rounded-xl border bg-muted/50 p-3 transition-colors sm:w-72 ${dragOver === s.id ? "border-primary bg-accent" : ""}`}
              >
                <header className="mb-3 flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.tone}`} />
                  <h2 className="text-sm font-semibold">{s.label}</h2>
                  <span className="ml-auto text-xs text-muted-foreground">{col.length}</span>
                </header>
                <div className="flex min-h-24 flex-col gap-2">
                  {col.map((l) => (
                    <div
                      key={l.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("id", l.id)}
                      onClick={() => window.open(mapsUrl(l), "_blank", "noopener,noreferrer")}
                      className="cursor-pointer rounded-lg border bg-card p-3 shadow-card transition-shadow hover:shadow-glow"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <a href={mapsUrl(l)} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="font-semibold leading-tight hover:underline">{l.name}</a>
                        {l.value ? <span className="shrink-0 rounded-full bg-accent px-2 text-xs font-semibold text-accent-foreground">{euro(l.value)}</span> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{l.category} · {l.city}</p>
                      {l.followUp && (
                        <p className="mt-2 flex items-center gap-1 text-xs text-primary">
                          <Bell className="h-3 w-3" />{new Date(l.followUp).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })}
                        </p>
                      )}
                      <div onClick={(e) => e.stopPropagation()} className="mt-2">
                        <div className="mb-2 flex flex-wrap gap-1">
                          <Button asChild size="sm"><a href={`/anteprima?d=${encodePreview(previewFromLead(l))}`} target="_blank" rel="noreferrer"><Globe className="h-4 w-4" />Anteprima sito</a></Button>
                          <Button variant="ghost" size="sm" aria-label={`Modifica ${l.name}`} onClick={() => setOpenId(l.id)}><Pencil />Modifica</Button>
                        </div>
                        <Select value={l.stage} onValueChange={(v) => move(l.id, v as Stage)}>
                          <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>{STAGES.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="z-[1100] overflow-y-auto">{open && <LeadDetail lead={open} onClose={() => setOpenId(null)} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function LeadDetail({ lead, onClose }: { lead: CrmLead; onClose: () => void }) {
  return (
    <>
      <SheetHeader>
        <SheetTitle>{lead.name}</SheetTitle>
        <SheetDescription>{lead.category} · {lead.address}</SheetDescription>
      </SheetHeader>
      <div className="mt-4 grid gap-5 px-4 pb-6">
        <Button asChild variant="outline"><a href={mapsUrl(lead)} target="_blank" rel="noreferrer"><ExternalLink />Scheda Google Maps</a></Button>
        <div className="grid grid-cols-2 gap-2">
          <Button asChild size="sm"><a href={`/anteprima?d=${encodePreview(previewFromLead(lead))}`} target="_blank" rel="noreferrer"><Globe className="h-4 w-4" />Crea anteprima sito</a></Button>
          <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/anteprima?d=${encodePreview(previewFromLead(lead))}`); toast.success("Link anteprima copiato"); }}><Copy className="h-4 w-4" />Copia link</Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="outline" size="sm" disabled={!lead.phone}>
            <a href={lead.phone ? `tel:${lead.phone.replace(/\s/g, "")}` : undefined}><Phone className="h-4 w-4" />{lead.phone ?? "No tel."}</a>
          </Button>
          <Button asChild variant="whatsapp" size="sm" disabled={!lead.phone}>
            <a href={lead.phone ? whatsappUrl(lead) : undefined} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
          </Button>
        </div>
        <Button asChild variant="outline" size="sm" disabled={!lead.phone}>
          <a href={lead.phone ? whatsappFollowUpUrl(lead) : undefined} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />Messaggio di follow-up</a>
        </Button>
        <ContactDiscovery lead={lead} onUpdate={(patch) => crm.update(lead.id, patch)} />
        <div className="grid gap-1.5">
          <Label>Stato</Label>
          <Select value={lead.stage} onValueChange={(v) => crm.update(lead.id, { stage: v as Stage })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent className="z-[1200]">{STAGES.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Valore potenziale (€)</Label>
          <Input type="number" min={0} step={100} value={lead.value ?? ""} placeholder="es. 1200" onChange={(e) => crm.update(lead.id, { value: e.target.value ? Number(e.target.value) : undefined })} />
          <div className="flex gap-1.5">
            {[500, 800, 1200, 2000].map((v) => (
              <button key={v} onClick={() => crm.update(lead.id, { value: v })} className="rounded-full border px-2 py-0.5 text-xs hover:bg-muted">{euro(v)}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label>Promemoria follow-up</Label>
          <Input type="datetime-local" value={lead.followUp ?? ""} onChange={(e) => crm.update(lead.id, { followUp: e.target.value || undefined })} />
        </div>
        <div className="grid gap-1.5">
          <Label>Note della chiamata</Label>
          <Textarea rows={6} value={lead.notes} placeholder="Cosa ha detto il titolare…" onChange={(e) => crm.update(lead.id, { notes: e.target.value })} />
        </div>
        <Button variant="ghost" className="text-destructive" onClick={() => { crm.remove(lead.id); onClose(); toast("Lead rimosso"); }}>
          <Trash2 className="h-4 w-4" />Rimuovi dal CRM
        </Button>
      </div>
    </>
  );
}
