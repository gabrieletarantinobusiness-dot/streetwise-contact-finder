import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Import, LayoutTemplate, Search } from "lucide-react";
import { toast } from "sonner";
import { StudioEditor } from "@/components/StudioEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { previewLink, useCrm } from "@/lib/crm-store";
import { decodePreview, encodePreview, previewFromLead } from "@/lib/site-preview";
import { isPreviewToken } from "@/lib/short-link";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>) => ({
    lead: typeof search["lead"] === "string" ? search["lead"] : undefined,
  }),
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow, noarchive" },
      { title: "Studio Anteprime — LeadHunter" },
      { name: "description", content: "Modifica le anteprime con una chat o con i campi, controllandole live in formato smartphone o desktop." },
      { property: "og:title", content: "Studio Anteprime — LeadHunter" },
      { property: "og:description", content: "Rifinisci ogni sito bozza e aggiorna lo stesso link breve inviato al cliente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudioPage,
});

function StudioPage() {
  const leads = useCrm();
  const { lead: leadId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = leads.find((lead) => lead.id === leadId) ?? null;
  const [importValue, setImportValue] = useState("");

  const selectLead = (id: string) => {
    void navigate({ to: "/studio", search: { lead: id || undefined } });
  };

  const importLink = () => {
    const value = importValue.trim();
    if (!value) return;
    const tokenMatch = value.match(/\/p\/([a-f0-9]{32})(?:$|[?#/])/i);
    const token = tokenMatch?.[1] ?? (isPreviewToken(value) ? value : null);
    let encoded: string | null = null;
    try {
      encoded = new URL(value, window.location.origin).searchParams.get("d");
    } catch { /* The token-only case is handled below. */ }
    const imported = encoded ? decodePreview(encoded) : null;
    const found = leads.find((lead) => {
      if (token) return previewLink(lead).endsWith(`/p/${token}`);
      if (encoded && encodePreview(previewFromLead(lead)) === encoded) return true;
      // Older self-contained links still find their CRM lead after Studio edits.
      return !!imported && lead.name === imported.n && lead.category === imported.c && lead.city === imported.t;
    });
    if (!found) {
      toast.error("Questo link non corrisponde a un lead presente nel tuo CRM.");
      return;
    }
    selectLead(found.id);
    setImportValue("");
    toast.success(`Anteprima di ${found.name} importata`);
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="border-b bg-background">
        <div className="mx-auto max-w-[1800px] px-4 py-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary"><LayoutTemplate className="h-4 w-4" />Studio Anteprime</p>
              <h1 className="mt-1 text-2xl font-bold md:text-3xl">Descrivi la modifica. La chat la applica.</h1>
              <p className={`mt-1 text-sm text-muted-foreground ${selected ? "hidden sm:block" : ""}`}>Anteprima live sul telefono, salvataggio sul lead e stesso link breve già condiviso.</p>
            </div>
            <div className="w-full max-w-sm">
              <Label htmlFor="studio-lead">Lead da modificare</Label>
              <select id="studio-lead" className="mt-1.5 h-10 w-full rounded-md border bg-card px-3 text-sm" value={selected?.id ?? ""} onChange={(event) => selectLead(event.target.value)}>
                <option value="">Scegli un lead dal CRM…</option>
                {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.city}</option>)}
              </select>
            </div>
          </div>
          <div className={`mt-4 max-w-2xl gap-2 ${selected ? "hidden sm:flex" : "flex"}`}>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" value={importValue} onChange={(event) => setImportValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") importLink(); }} placeholder="Incolla un link breve o un’anteprima creata dal tuo CRM" aria-label="Link anteprima da importare" />
            </div>
            <Button variant="outline" onClick={importLink} disabled={!importValue.trim() || !leads.length}><Import />Importa</Button>
          </div>
        </div>
      </div>

      {selected ? <StudioEditor key={selected.id} lead={selected} /> : (
        <div className="mx-auto max-w-5xl px-4 py-10">
          {leads.length ? (
            <>
              <h2 className="text-xl font-semibold">Scegli un’anteprima da aprire</h2>
              <p className="mt-1 text-sm text-muted-foreground">Puoi partire dal menu qui sopra, da un link oppure direttamente da una scheda del CRM.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {leads.slice(0, 12).map((lead) => (
                  <button key={lead.id} onClick={() => selectLead(lead.id)} className="rounded-2xl border bg-card p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-primary hover:shadow-glow">
                    <span className="font-display text-lg font-semibold">{lead.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{lead.category} · {lead.city}</span>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><LayoutTemplate className="h-4 w-4" />Modifica anteprima</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
              <LayoutTemplate className="mx-auto h-10 w-10 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold">Il tuo Studio è pronto</h2>
              <p className="mt-2 text-sm text-muted-foreground">Salva prima un’attività nel CRM: la sua anteprima diventerà modificabile qui.</p>
              <Button asChild className="mt-5"><Link to="/">Trova attività</Link></Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
