import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Globe, List, Map as MapIcon, MapPin, MessageCircle, Phone, Plus, Search, Star, Check, Download, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { WhatsappSafeBadge } from "@/components/WhatsappSafeBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, distanceKm, hasNoReviews, isHotLead, leadScore, mapsUrl, whatsappSafe, whatsappUrl, type Category, type Lead } from "@/lib/leads-data";
import { crm, useCrm, emailsCsv } from "@/lib/crm-store";
import { enrichLeadContacts } from "@/lib/enrich.functions";

import { useServerFn } from "@tanstack/react-start";
import { searchPlaces, provinceTowns } from "@/lib/places.functions";
import { mergeLeads } from "@/lib/sweep";
import { searchDirectory } from "@/lib/directory.functions";
import { verifyWebsite } from "@/lib/website.functions";
import { applySiteCache, CONTACT_RUN_MAX, pendingSiteChecks, rememberSiteCheck, SITE_CHECK_MAX } from "@/lib/site-cache";
import { loadSnapshot, saveSnapshot, validSearchRadius } from "@/lib/search-cache";
import { SearchAccess } from "@/components/SearchAccess";
import { useSearchAuth } from "@/components/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { ContactDiscovery } from '@/components/ContactDiscovery';
import { findLeadEmailsFree } from '@/lib/free-emails.functions';
import { discoverLeadEmailAutomatically } from '@/lib/auto-email';
import { startApifyLeadSearch, pollApifyLeadSearch } from '@/lib/apify.functions';
import { readApifyRun, writeApifyRun } from '@/lib/apify-cache';
import { AgentRunButton } from '@/components/AgentRunButton';

const LeadMap = lazy(() => import("@/components/LeadMap"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow, noarchive" },
      { title: "Lead Finder — Attività senza sito web | LeadHunter" },
      { name: "description", content: "Cerca attività locali senza sito web per città e categoria, su lista o mappa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
  const [mobileOnly, setMobileOnly] = useState(false);
  const [minReviews, setMinReviews] = useState("0");
  const [sort, setSort] = useState<"distance" | "reviews" | "score">("score");
  const [view, setView] = useState<"list" | "map">("list");
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [center, setCenter] = useState({ lat: 41.9028, lng: 12.4964 });
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [searchRadius, setSearchRadius] = useState(15);
  const { user, ready } = useSearchAuth();
  const findPlaces = useServerFn(searchPlaces);
  const findDirectory = useServerFn(searchDirectory);
  const [source, setSource] = useState<"osm" | "pg" | "apify">("pg");
  const requestId = useRef(0);
  const saved = useCrm();
  const savedIds = useMemo(() => new Set(saved.map((s) => s.id)), [saved]);
  const [restoredUserId, setRestoredUserId] = useState<string | null>(null);

  useEffect(() => {
    requestId.current += 1;
    setLeads([]); setSearched(false); setLoading(false); setError("");
    setRestoredUserId(null);
    // Restore the last search so leaving the app never loses the results.
    // Reads localStorage, so it must run after hydration, not during render.
    if (!user) return;
    const s = loadSnapshot(user.id);
    if (s) {
      setQuery(s.query); setRadius(s.radius); setCats(s.cats);
      setLeads(applySiteCache(s.leads)); setCenter(s.center); setCity(s.city);
      setSearchRadius(s.searchRadius); setSearched(true);
      if (s.filters) {
        setNoSite(s.filters.noSite); setPhoneOnly(s.filters.phoneOnly); setMobileOnly(!!s.filters.mobileOnly);
        setMinReviews(s.filters.minReviews); setSort(s.filters.sort); setView(s.filters.view);
      }
    }
    setRestoredUserId(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (!user || restoredUserId !== user.id || !searched || loading) return;
    saveSnapshot({ query, radius, cats, city, center, searchRadius, leads, userId: user.id,
      filters: { noSite, phoneOnly, mobileOnly, minReviews, sort, view } });
  }, [user?.id, restoredUserId, searched, loading, query, radius, cats, city, center, searchRadius, leads, noSite, phoneOnly, mobileOnly, minReviews, sort, view]);

  const results = useMemo(() => leads
      .map((l) => ({ ...l, distance: distanceKm(center, l), score: leadScore(l) }))
       .filter((l) => city.startsWith("Provincia di ") || l.distance <= Math.min(Number(validSearchRadius(radius)), searchRadius))
      .filter((l) => !cats.length || cats.includes(l.category))
      .filter((l) => !noSite || !l.website)
      .filter((l) => !phoneOnly || l.phone)
      .filter((l) => !mobileOnly || !!whatsappSafe(l))
      .filter((l) => hasNoReviews(l) || l.reviews >= Number(minReviews))
      .sort((a, b) => (sort === "distance" ? a.distance - b.distance : sort === "reviews" ? b.reviews - a.reviews : b.score - a.score)),
    [leads, center, city, radius, searchRadius, cats, noSite, phoneOnly, mobileOnly, minReviews, sort]);

  // A website check costs a paid web lookup, so it never runs by itself: you
  // start it, it covers at most SITE_CHECK_MAX businesses, and every result is
  // remembered so a business is looked up only once, ever.
  const checkSite = useServerFn(verifyWebsite);
  const pendingSites = useMemo(() => pendingSiteChecks(leads), [leads]);
  const [siteRun, setSiteRun] = useState<{ done: number; total: number } | null>(null);
  const verifySites = async () => {
    const queue = pendingSites.slice(0, SITE_CHECK_MAX);
    if (!queue.length) { toast.info("Tutti i siti risultano già verificati."); return; }
    setSiteRun({ done: 0, total: queue.length });
    let done = 0;
    for (const l of queue) {
      try {
        const { website } = await checkSite({ data: { name: l.name, city: l.city || city } });
        const patch: Partial<Lead> = website ? { website, websiteCheck: "found" } : { websiteCheck: "none" };
        rememberSiteCheck(l.id, website ?? null);
        setLeads((prev) => prev.map((x) => (x.id === l.id ? { ...x, ...patch } : x)));
        crm.update(l.id, patch);
      } catch { /* leave it unchecked: it can be retried later */ }
      setSiteRun((m) => m && { ...m, done: ++done });
    }
    setSiteRun(null);
  };

  const startApify = useServerFn(startApifyLeadSearch);
  const pollApify = useServerFn(pollApifyLeadSearch);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || loading) return;
    const id = ++requestId.current;
    setLoading(true); setError(""); setLeads([]); setSearched(false); setMail(null);
    try {
      let result: { leads: Lead[]; center: { lat: number; lng: number }; city: string; truncated: boolean; source?: 'apify' };
      if (source === 'apify') {
        const started = readApifyRun(query, cats) ?? await startApify({ data: { query, categories: cats } });
        writeApifyRun(query, cats, started);
        let completed: typeof result | undefined;
        for (let attempt = 0; attempt < 45; attempt++) {
          if (attempt) await new Promise(resolve => setTimeout(resolve, 4000));
          if (requestId.current !== id) return;
          const polled = await pollApify({ data: { ...started, query, categories: cats } });
          if (polled.status === 'SUCCEEDED') { completed = polled; break; }
        }
        if (!completed) throw new Error('Apify sta ancora lavorando: premi Cerca tra poco per riprendere la stessa scansione senza consumare nuovo credito.');
        result = completed;
      } else {
        result = source === 'pg'
          ? await findDirectory({ data: { query, categories: cats } })
          : await findPlaces({ data: { query, radius: Number(radius) as 5 | 10 | 15 | 30, categories: cats } });
      }
      if ('partial' in result && result.partial) toast.info('Alcune pagine di PagineGialle non hanno risposto: risultati parziali.');
      if (requestId.current !== id) return;
      const withCache = applySiteCache(result.leads);
      setMinReviews('0');
      if (result.truncated) toast.info(source === 'apify' ? 'Raggiunto il limite gratuito controllato di 100 attività per questa ricerca.' : 'Mostrati i primi 1500 risultati: riduci il raggio per una zona più precisa.');
      setLeads(withCache); setCenter(result.center); setCity(result.city); setSearchRadius(Number(radius)); setSearched(true);
    } catch (err) {
      if (requestId.current !== id) return;
      setError(err instanceof Error ? err.message : "Ricerca non riuscita. Riprova.");
    } finally { if (requestId.current === id) setLoading(false); }
  };

  const listTowns = useServerFn(provinceTowns);
  const [sweep, setSweep] = useState<{ done: number; total: number; town: string } | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const stopSweep = useRef(false);
  // Free province sweep: every comune, all categories, PagineGialle + OpenStreetMap, merged without duplicates.
  const runSweep = async () => {
    if (!user || loading || sweep || agentBusy) return;
    const id = ++requestId.current;
    stopSweep.current = false; setError(""); setMail(null);
    try {
      setSweep({ done: 0, total: 0, town: "elenco comuni…" });
      const towns = await listTowns({ data: { province: query } });
      let all: Lead[] = []; let first = true; let failed = 0;
      setLeads([]); setSearched(true); setMinReviews("0");
      for (let i = 0; i < towns.length; i++) {
        if (stopSweep.current || requestId.current !== id) break;
        const town = towns[i]!;
        setSweep({ done: i, total: towns.length, town });
        const [pg, osm] = await Promise.allSettled([
          findDirectory({ data: { query: town, categories: [] } }),
          findPlaces({ data: { query: `${town}, ${query}`, radius: 5, categories: [] } }),
        ]);
        for (const r of [pg, osm]) {
          if (r.status !== "fulfilled") { failed++; continue; }
          all = mergeLeads(all, r.value.leads);
          if (first) { setCenter(r.value.center); setCity(`Provincia di ${query}`); setSearchRadius(30); first = false; }
        }
        setLeads(applySiteCache(all));
      }
      toast.success(`Ricerca a tappeto: ${all.length} attività uniche${failed ? ` (${failed} letture non riuscite)` : ""}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ricerca a tappeto non riuscita.");
    } finally { setSweep(null); }
  };

  const enrich = useServerFn(enrichLeadContacts);
  const [mail, setMail] = useState<{ done: number; total: number; blob?: Blob } | null>(null);
  const collectEmails = async () => {
    const all = results.filter((l) => !l.website);
    const targets = all.slice(0, CONTACT_RUN_MAX);
    if (all.length > targets.length) toast.info(`Cerco email per i primi ${targets.length} su ${all.length}: così la ricerca resta economica.`);
    if (!targets.length) { toast.info("Nessuna attività senza sito nei risultati."); return; }
    setMail({ done: 0, total: targets.length });
    const found = new Map<string, Lead>();
    let i = 0, done = 0;
    const worker = async () => {
      while (i < targets.length) {
        const l = targets[i++];
        if (!l) break;
        let lead: Lead = l;
        if (l.source !== "osm" && !l.contactsCheckedAt) {
          try {
            const c = await enrich({ data: { name: l.name, city: l.city || city, category: l.category, address: l.address } });
            const patch: Partial<Lead> = { emails: c.emails, extraPhones: c.phones, contactSources: c.sources, contactsCheckedAt: c.checkedAt,
              ...(c.facebook ? { facebook: c.facebook } : {}), ...(c.instagram ? { instagram: c.instagram } : {}),
              ...(c.linkedin ? { linkedin: c.linkedin } : {}), ...(c.owner ? { owner: c.owner } : {}),
              ...(c.website ? { website: c.website, websiteCheck: "found" as const } : {}) };
            lead = { ...l, ...patch };
            setLeads((prev) => prev.map((x) => (x.id === l.id ? { ...x, ...patch } : x)));
            crm.update(l.id, patch);
          } catch { /* skip this business */ }
        }
        found.set(l.id, lead);
        setMail((m) => m && { ...m, done: ++done });
      }
    };
    await Promise.all(Array.from({ length: 1 }, worker));
    const list = [...found.values()];
    const count = list.filter((l) => !l.website).reduce((n, l) => n + (l.emails?.length ?? 0), 0);
    setMail({ done, total: targets.length, blob: emailsCsv(list) });
    toast.success(`${count} email trovate`);
  };
  const downloadMail = () => {
    if (!mail?.blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(mail.blob);
    a.download = `email-senza-sito-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };

  const toggleCat = (c: Category) => setCats((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  return (
    <div className="bg-hero">
      <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
        <h1 className="text-3xl font-bold md:text-4xl">
          Trova clienti <span className="text-primary">senza sito web</span>
        </h1>
        <p className="mt-1 text-muted-foreground">{source === 'pg' ? "Dati dall'elenco pubblico PagineGialle" : source === 'apify' ? 'Google Maps tramite il tuo piano gratuito Apify · massimo 100 attività per ricerca' : 'Dati © OpenStreetMap contributors · ODbL'} · sito non indicato ≠ sito inesistente.</p>
         {ready && !user && <SearchAccess />}
         {user && <Button variant="link" className="mt-2" onClick={() => { void supabase.auth.signOut(); }}>Esci</Button>}

        <form onSubmit={search} className="mt-6 flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-card sm:flex-row">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Città, provincia o CAP" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Città, provincia o CAP" className="h-11 border-0 pl-9 shadow-none focus-visible:ring-0" />
          </div>
          <Select value={source} onValueChange={(v) => { if (v === 'osm' || v === 'pg' || v === 'apify') setSource(v); }}>
            <SelectTrigger aria-label="Fonte dei dati" className="h-11 sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pg">PagineGialle</SelectItem>
              <SelectItem value="osm">OpenStreetMap</SelectItem>
              <SelectItem value="apify">Google Maps (Apify)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={radius} disabled={source !== 'osm'} onValueChange={(value) => { if (value) setRadius(validSearchRadius(value, radius)); }}>
            <SelectTrigger className="h-11 sm:w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["5", "10", "15", "30"].map((r) => <SelectItem key={r} value={r}>{r} km</SelectItem>)}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={!user || loading || !ready} className="h-11 shadow-glow"><Search className="h-4 w-4" />{loading ? "Ricerca…" : "Cerca"}</Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {sweep ? <>
            <span className="text-sm">Ricerca a tappeto: {sweep.total ? `${sweep.done}/${sweep.total} comuni · ${sweep.town}` : sweep.town} · {leads.length} attività</span>
            <Button size="sm" variant="outline" onClick={() => { stopSweep.current = true; }}>Ferma</Button>
          </> : <Button size="sm" variant="secondary" disabled={!user || loading || agentBusy || !ready} onClick={() => { void runSweep(); }}>Ricerca a tappeto in tutta la provincia</Button>}
          <AgentRunButton province={query} disabled={loading || !!sweep} onBusyChange={setAgentBusy} />
          <span className="text-xs text-muted-foreground">Tutti i comuni e tutte le categorie, PagineGialle + OpenStreetMap senza doppioni · gratis. Scrivi il nome della provincia sopra.</span>
        </div>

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
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Switch checked={mobileOnly} onCheckedChange={setMobileOnly} />
            Solo Cellulari / WhatsApp sicuro
          </label>
          <Select value={minReviews} onValueChange={setMinReviews} disabled={leads.some(hasNoReviews)}>
            <SelectTrigger className="h-8 w-40 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">{leads.some(hasNoReviews) ? "Recensioni non disponibili" : "Tutte le recensioni"}</SelectItem>
              <SelectItem value="10">10+ recensioni</SelectItem>
              <SelectItem value="25">25+ recensioni</SelectItem>
              <SelectItem value="50">50+ recensioni</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mt-6 flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{results.length}</span> attività{searched ? ` a ${city}` : ""}
          </p>
          <div className="flex items-center gap-2">
            {siteRun ? (
              <Button size="sm" variant="outline" disabled>Verifico {siteRun.done}/{siteRun.total}</Button>
            ) : pendingSites.length ? (
              <Button size="sm" variant="outline" disabled={!user} onClick={verifySites} title="Ogni verifica è una ricerca web a pagamento">
                <Globe className="h-4 w-4" />Verifica siti ({Math.min(pendingSites.length, SITE_CHECK_MAX)})
              </Button>
            ) : null}
            {mail?.blob ? (
              <Button size="sm" onClick={downloadMail}><Download className="h-4 w-4" />Scarica CSV email</Button>
            ) : (
              <Button size="sm" variant="outline" disabled={!user || !results.length || !!mail} onClick={collectEmails}>
                <Mail className="h-4 w-4" />{mail ? `Cerco email ${mail.done}/${mail.total}` : `CSV email (max ${CONTACT_RUN_MAX})`}
              </Button>
            )}
            {view === "list" && (
              <Select value={sort} onValueChange={(v) => setSort(v as "distance" | "reviews" | "score")}>
                <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="score">Più promettenti</SelectItem>
                  <SelectItem value="distance">Più vicine</SelectItem>
                  {!leads.some(hasNoReviews) && <SelectItem value="reviews">Più recensioni</SelectItem>}
                </SelectContent>
              </Select>
            )}
            <div className="flex rounded-lg border bg-card p-0.5">
              <Button aria-label="Vista elenco" size="sm" variant={view === "list" ? "secondary" : "ghost"} onClick={() => setView("list")}><List className="h-4 w-4" /></Button>
              <Button aria-label="Vista mappa" size="sm" variant={view === "map" ? "secondary" : "ghost"} onClick={() => setView("map")}><MapIcon className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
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
              {results.map((l) => <LeadCard key={l.id} lead={l} distance={l.distance} saved={savedIds.has(l.id)} onUpdate={(patch) => {
                setLeads((previous) => previous.map((item) => item.id === l.id ? { ...item, ...patch } : item));
                if (savedIds.has(l.id)) crm.update(l.id, patch);
              }} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LeadCard({ lead, distance, saved, onUpdate }: { lead: Lead; distance: number; saved: boolean; onUpdate: (patch: Partial<Lead>) => void }) {
  const { user } = useSearchAuth();
  const findFree = useServerFn(findLeadEmailsFree);
  const [autoEmail, setAutoEmail] = useState(false);
  const save = async () => {
    const added = crm.add(lead);
    if (!added && lead.emails?.length) { toast.info("Già presente nel CRM, con email"); return; }
    toast.success(added ? `${lead.name} salvato nel CRM · ricerca email automatica` : "Riprovo la ricerca email automatica");
    if (!user) { toast.info("Accedi per avviare la ricerca email automatica"); return; }
    setAutoEmail(true);
    const result = await discoverLeadEmailAutomatically(lead, findFree);
    if (result.patch) onUpdate(result.patch);
    setAutoEmail(false);
    if (result.status === 'found') toast.success(`${result.patch?.emails?.length ?? 0} email pubblicata salvata con fonte`);
    else if (result.status === 'none') toast.info("Nessuna email pubblicata trovata per questo lead");
    else if (result.status === 'quota') toast.warning("Limite di 300 ricerche email raggiunto: riprende domani");
    else if (result.status === 'retry') toast.warning("Servizi non disponibili: la ricerca riprenderà dal CRM");
  };
  return (
    <article onClick={(e) => { if ((e.target as HTMLElement).closest("a, button")) return; window.open(mapsUrl(lead), "_blank", "noopener,noreferrer"); }} className="cursor-pointer flex flex-col rounded-xl border bg-card p-4 shadow-card transition-transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold"><a href={mapsUrl(lead)} target="_blank" rel="noreferrer" className="hover:underline">{lead.name}</a></h3>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{lead.category}</p>
          <div className="mt-1 flex flex-wrap gap-1"><WhatsappSafeBadge lead={lead} /></div>
          {isHotLead(lead) && <span className="mt-1 inline-block rounded-full bg-warning/15 px-2 py-0.5 text-xs font-bold text-warning">🔥 Lead caldo</span>}
        </div>
        {lead.website ? (
          <a href={lead.website} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Globe className="h-3 w-3" />Ha sito</a>
        ) : (
          lead.websiteCheck === "none"
            ? <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">Nessun sito (verificato)</span>
            : <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Sito non indicato</span>
        )}
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{lead.address} · {distance.toFixed(1)} km
      </p>
      <a href={mapsUrl(lead)} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-sm hover:underline">
        {hasNoReviews(lead) ? <span className="text-muted-foreground">{lead.source === "pg" ? "Scheda PagineGialle" : "Scheda OpenStreetMap"} · recensioni non disponibili</span> : <>
          <Star className="h-3.5 w-3.5 fill-warning text-warning" />
          <span className="font-semibold">{lead.rating}</span>
          <span className="text-muted-foreground">({lead.reviews} recensioni · dati salvati)</span></>}
      </a>
      <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
        <Button asChild variant="outline" size="sm" disabled={!lead.phone}>
          <a href={lead.phone ? `tel:${lead.phone.replace(/\s/g, "")}` : undefined} aria-disabled={!lead.phone}><Phone className="h-4 w-4" />Chiama</a>
        </Button>
        <Button asChild size="sm" variant="whatsapp" disabled={!lead.phone} title="Disponibilità WhatsApp non verificata">
          <a href={whatsappUrl(lead)} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
        </Button>
        <Button size="sm" variant={saved ? "secondary" : "default"} disabled={autoEmail} onClick={() => void save()}>
          {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{autoEmail ? "Cerco email…" : saved ? "Salvato" : "CRM"}
        </Button>
      </div>
      <ContactDiscovery lead={lead} onUpdate={onUpdate} />
    </article>
  );
}
