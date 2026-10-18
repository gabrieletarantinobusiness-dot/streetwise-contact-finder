import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Globe, List, Map as MapIcon, MapPin, MessageCircle, Phone, Plus, Search, Star, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_LEADS, CATEGORIES, CITIES, distanceKm, mapsUrl, resolveCity, whatsappUrl, type Category, type Lead } from "@/lib/leads-data";
import { crm, useCrm } from "@/lib/crm-store";

const LeadMap = lazy(() => import("@/components/LeadMap"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lead Finder — Attività senza sito web | LeadHunter" },
      { name: "description", content: "Cerca attività locali senza sito web per città e categoria, su lista o mappa." },
      { property: "og:title", content: "Lead Finder — LeadHunter" },
      { property: "og:description", content: "Trova ristoranti, idraulici, parrucchieri e altre attività senza sito web vicino a te." },
    ],
  }),
  component: LeadFinder,
});

function LeadFinder() {
  const [query, setQuery] = useState("Roma");
  const [city, setCity] = useState("Roma");
  const [radius, setRadius] = useState("15");
  const [cats, setCats] = useState<Category[]>([]);
  const [noSite, setNoSite] = useState(true);
  const [phoneOnly, setPhoneOnly] = useState(false);
  const [minReviews, setMinReviews] = useState("0");
  const [sort, setSort] = useState<"distance" | "reviews">("distance");
  const [view, setView] = useState<"list" | "map">("list");
  const [loading, setLoading] = useState(true);
  const saved = useCrm();
  const savedIds = useMemo(() => new Set(saved.map((s) => s.id)), [saved]);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, [city, radius, cats, noSite, phoneOnly, minReviews]);

  const center = CITIES[city] ?? CITIES["Roma"]!;
  const results = useMemo(() => {
    return ALL_LEADS.filter((l) => l.city === city)
      .map((l) => ({ ...l, distance: distanceKm(center, l) }))
      .filter((l) => l.distance <= Number(radius))
      .filter((l) => !cats.length || cats.includes(l.category))
      .filter((l) => !noSite || !l.website)
      .filter((l) => !phoneOnly || l.phone)
      .filter((l) => l.reviews >= Number(minReviews))
      .sort((a, b) => (sort === "distance" ? a.distance - b.distance : b.reviews - a.reviews));
  }, [city, center, radius, cats, noSite, phoneOnly, minReviews, sort]);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const c = resolveCity(query);
    if (!c) {
      toast.error("Località non trovata", { description: "Dati demo disponibili: Roma, Milano, Napoli, Torino, Palermo." });
      return;
    }
    setCity(c);
    setQuery(c);
  };

  const toggleCat = (c: Category) => setCats((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  return (
    <div className="bg-hero">
      <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
        <h1 className="text-3xl font-bold md:text-4xl">
          Trova clienti <span className="text-primary">senza sito web</span>
        </h1>
        <p className="mt-1 text-muted-foreground">Cerca attività locali, contattale in un click, gestiscile nel CRM.</p>

        <form onSubmit={search} className="mt-6 flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-card sm:flex-row">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Città, provincia o CAP" className="h-11 border-0 pl-9 shadow-none focus-visible:ring-0" />
          </div>
          <Select value={radius} onValueChange={setRadius}>
            <SelectTrigger className="h-11 sm:w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["5", "10", "15", "30"].map((r) => <SelectItem key={r} value={r}>{r} km</SelectItem>)}
            </SelectContent>
          </Select>
          <Button type="submit" className="h-11 shadow-glow"><Search className="h-4 w-4" />Cerca</Button>
        </form>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => toggleCat(c)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors ${cats.includes(c) ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border bg-card px-4 py-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Switch checked={noSite} onCheckedChange={setNoSite} />
            Solo attività senza sito web
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={phoneOnly} onCheckedChange={setPhoneOnly} />
            Solo con telefono
          </label>
          <Select value={minReviews} onValueChange={setMinReviews}>
            <SelectTrigger className="h-8 w-40 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Tutte le recensioni</SelectItem>
              <SelectItem value="10">10+ recensioni</SelectItem>
              <SelectItem value="25">25+ recensioni</SelectItem>
              <SelectItem value="50">50+ recensioni</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{results.length}</span> attività a {city}
          </p>
          <div className="flex items-center gap-2">
            {view === "list" && (
              <Select value={sort} onValueChange={(v) => setSort(v as "distance" | "reviews")}>
                <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="distance">Più vicine</SelectItem>
                  <SelectItem value="reviews">Più recensioni</SelectItem>
                </SelectContent>
              </Select>
            )}
            <div className="flex rounded-lg border bg-card p-0.5">
              <Button size="sm" variant={view === "list" ? "secondary" : "ghost"} onClick={() => setView("list")}><List className="h-4 w-4" /></Button>
              <Button size="sm" variant={view === "map" ? "secondary" : "ghost"} onClick={() => setView("map")}><MapIcon className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          {view === "map" ? (
            <ClientOnly fallback={<Skeleton className="h-[60vh] w-full rounded-xl" />}>
              <Suspense fallback={<Skeleton className="h-[60vh] w-full rounded-xl" />}>
                <LeadMap leads={results} center={center} />
              </Suspense>
            </ClientOnly>
          ) : loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">Nessuna attività trovata con questi filtri.</div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((l) => <LeadCard key={l.id} lead={l} distance={l.distance} saved={savedIds.has(l.id)} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LeadCard({ lead, distance, saved }: { lead: Lead; distance: number; saved: boolean }) {
  const save = () => {
    if (crm.add(lead)) toast.success(`${lead.name} salvato nel CRM`);
    else toast.info("Già presente nel CRM");
  };
  return (
    <article className="flex flex-col rounded-xl border bg-card p-4 shadow-card transition-transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">{lead.name}</h3>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{lead.category}</p>
        </div>
        {lead.website ? (
          <a href={lead.website} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Globe className="h-3 w-3" />Ha sito</a>
        ) : (
          <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">Nessun sito web</span>
        )}
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{lead.address} · {distance.toFixed(1)} km
      </p>
      <a href={mapsUrl(lead)} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-sm hover:underline">
        <Star className="h-3.5 w-3.5 fill-warning text-warning" />
        <span className="font-semibold">{lead.rating}</span>
        <span className="text-muted-foreground">({lead.reviews} recensioni · Google Maps)</span>
      </a>
      <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
        <Button asChild variant="outline" size="sm" disabled={!lead.phone}>
          <a href={lead.phone ? `tel:${lead.phone.replace(/\s/g, "")}` : undefined} aria-disabled={!lead.phone}><Phone className="h-4 w-4" />Chiama</a>
        </Button>
        <Button asChild size="sm" variant="whatsapp">
          <a href={whatsappUrl(lead)} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
        </Button>
        <Button size="sm" variant={saved ? "secondary" : "default"} onClick={save}>
          {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{saved ? "Salvato" : "CRM"}
        </Button>
      </div>
    </article>
  );
}
