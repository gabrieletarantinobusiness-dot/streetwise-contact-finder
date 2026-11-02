import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MapPin, Phone, Star, Clock, MessageCircle, Navigation, Check, Quote, ChevronDown, Award, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodePreview, THEME_COPY, themeFor, type PreviewTheme } from "@/lib/site-preview";
import food from "@/assets/preview-food.jpg";
import beauty from "@/assets/preview-beauty.jpg";
import health from "@/assets/preview-health.jpg";
import craft from "@/assets/preview-craft.jpg";

const IMAGES: Record<PreviewTheme, string> = { food, beauty, health, craft };

type Item = { name: string; desc: string; price: string };
const EXTRA: Record<PreviewTheme, {
  story: string; menuTitle: string; menu: Record<string, Item[]>;
  reviews: { name: string; text: string }[]; faq: [string, string][];
}> = {
  food: {
    story: "Ingredienti freschi, ricette di casa e un'accoglienza che fa sentire come in famiglia. Ogni piatto nasce dalla passione per la buona cucina italiana.",
    menuTitle: "Il nostro menu",
    menu: {
      Specialità: [
        { name: "Margherita della casa", desc: "Pomodoro San Marzano, fiordilatte, basilico", price: "7€" },
        { name: "Diavola", desc: "Salame piccante, mozzarella, olio al peperoncino", price: "9€" },
        { name: "Bufala e crudo", desc: "Mozzarella di bufala, prosciutto crudo, rucola", price: "12€" },
      ],
      Antipasti: [
        { name: "Fritto misto", desc: "Supplì, crocchette e fiori di zucca", price: "8€" },
        { name: "Bruschette", desc: "Pomodoro fresco, aglio e origano", price: "5€" },
      ],
      Dolci: [
        { name: "Tiramisù", desc: "Ricetta della nonna", price: "5€" },
        { name: "Cannolo siciliano", desc: "Ricotta fresca e pistacchio", price: "4€" },
      ],
    },
    reviews: [
      { name: "Giulia R.", text: "Pizza buonissima e personale gentilissimo. Torneremo sicuramente!" },
      { name: "Marco T.", text: "Ingredienti di qualità e prezzi onesti. Il posto giusto per una cena tra amici." },
      { name: "Sara L.", text: "Atmosfera accogliente, servizio veloce. Consigliatissimo." },
    ],
    faq: [["Posso prenotare un tavolo?", "Sì, chiamaci o scrivici su WhatsApp e ti confermiamo subito."], ["Fate asporto?", "Certo, puoi ordinare e ritirare quando vuoi."], ["Ci sono opzioni vegetariane?", "Sì, molti piatti sono vegetariani o adattabili."]],
  },
  beauty: {
    story: "Un ambiente rilassante, professionisti aggiornati e prodotti di qualità: ogni trattamento è pensato su misura per te.",
    menuTitle: "Trattamenti",
    menu: {
      Capelli: [{ name: "Taglio e piega", desc: "Consulenza di stile inclusa", price: "da 30€" }, { name: "Colore", desc: "Prodotti professionali delicati", price: "da 45€" }],
      Viso: [{ name: "Pulizia viso", desc: "Trattamento completo e idratante", price: "da 40€" }],
      Corpo: [{ name: "Massaggio relax", desc: "50 minuti di puro benessere", price: "da 50€" }],
    },
    reviews: [{ name: "Elena M.", text: "Professionali e attente. Esco sempre felice!" }, { name: "Chiara B.", text: "Ambiente pulito e rilassante, risultato perfetto." }, { name: "Laura P.", text: "Le consiglio a tutte le mie amiche." }],
    faq: [["Serve prenotare?", "Consigliamo di prenotare per garantirti l'orario che preferisci."], ["Che prodotti usate?", "Solo linee professionali."], ["Fate pacchetti regalo?", "Sì, chiedici le gift card."]],
  },
  health: {
    story: "Competenza, ascolto e attenzione alla persona. Ti accompagniamo con un percorso chiaro e personalizzato.",
    menuTitle: "Servizi",
    menu: {
      Visite: [{ name: "Prima visita", desc: "Valutazione completa", price: "su richiesta" }, { name: "Controllo", desc: "Follow-up periodico", price: "su richiesta" }],
      Percorsi: [{ name: "Percorso personalizzato", desc: "Piano su misura per i tuoi obiettivi", price: "su richiesta" }],
    },
    reviews: [{ name: "Paolo G.", text: "Grande professionalità e disponibilità." }, { name: "Anna V.", text: "Mi sono sentita ascoltata e seguita." }, { name: "Luca D.", text: "Puntuali e chiari in tutto." }],
    faq: [["Come prenoto?", "Chiamaci o scrivici su WhatsApp."], ["Avete orari flessibili?", "Sì, anche in fascia serale su richiesta."], ["Dove vi trovo?", "Trovi indirizzo e mappa qui sotto."]],
  },
  craft: {
    story: "Esperienza sul campo, materiali affidabili e preventivi chiari. Interveniamo rapidamente e lavoriamo con cura.",
    menuTitle: "Servizi",
    menu: {
      Interventi: [{ name: "Riparazioni", desc: "Rapide e garantite", price: "su preventivo" }, { name: "Installazioni", desc: "Lavoro a regola d'arte", price: "su preventivo" }],
      Assistenza: [{ name: "Urgenze", desc: "Interventi in giornata in zona", price: "su preventivo" }],
    },
    reviews: [{ name: "Roberto F.", text: "Puntuali, precisi e prezzo onesto." }, { name: "Silvia C.", text: "Problema risolto in un'ora. Bravissimi." }, { name: "Davide N.", text: "Seri e affidabili, li richiamerò." }],
    faq: [["Il preventivo è gratuito?", "Sì, sempre."], ["Venite in zona?", "Copriamo la città e i dintorni."], ["Lavori garantiti?", "Tutti i nostri interventi sono garantiti."]],
  },
};

export const Route = createFileRoute("/anteprima")({
  validateSearch: (s: Record<string, unknown>) => ({ d: typeof s["d"] === "string" ? s["d"] : "" }),
  head: () => ({
    meta: [
      { title: "Anteprima sito — LeadHunter" },
      { name: "description", content: "Bozza del nuovo sito web per la tua attività." },
      { property: "og:title", content: "Ecco la bozza del tuo nuovo sito" },
      { property: "og:description", content: "Un'anteprima creata apposta per la tua attività." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PreviewPage,
});

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { el.classList.add("pv-in"); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`pv-reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (x: number, y: number) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (x - r.left) / r.width - 0.5, py = (y - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${px * 16}deg) rotateX(${-py * 16}deg) scale(1.03)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; };
  return (
    <div ref={ref} className={`pv-tilt ${className}`}
      onPointerMove={(e) => move(e.clientX, e.clientY)} onPointerLeave={reset} onPointerUp={reset}>
      {children}
    </div>
  );
}

function Stars({ r }: { r: number }) {
  return <div className="flex text-warning">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(r) ? "fill-current" : "opacity-40"}`} />)}</div>;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{children}</p>;
}

function PreviewPage() {
  const { d } = Route.useSearch();
  const data = decodePreview(d);
  const [tab, setTab] = useState(0);
  const [faq, setFaq] = useState<number | null>(0);
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => {
    const on = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (!data) return <p className="p-10 text-center text-muted-foreground">Anteprima non valida.</p>;
  const theme = themeFor(data.c);
  const copy = THEME_COPY[theme];
  const extra = EXTRA[theme];
  const tabs = Object.keys(extra.menu);
  const tel = data.p?.replace(/\s/g, "");
  const wa = tel ? `https://wa.me/${tel.replace(/^\+/, "").replace(/^(?!39)/, "39")}` : undefined;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`;
  const mapSrc = `https://maps.google.com/maps?q=${data.lat},${data.lng}&z=15&output=embed`;
  const hero = Math.min(scrollY, 700);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background pb-24 text-foreground md:pb-0">
      <header className="fixed inset-x-0 top-0 z-20 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <span className="truncate font-display text-lg font-bold">{data.n}</span>
          <nav className="hidden gap-6 text-sm text-muted-foreground md:flex">
            <a href="#storia" className="hover:text-foreground">Chi siamo</a>
            <a href="#menu" className="hover:text-foreground">{extra.menuTitle}</a>
            <a href="#recensioni" className="hover:text-foreground">Recensioni</a>
            <a href="#contatti" className="hover:text-foreground">Contatti</a>
          </nav>
          {tel && <Button asChild size="sm"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
        </div>
      </header>

      {/* HERO 3D */}
      <section className="relative isolate overflow-hidden" style={{ perspective: "1200px" }}>
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <img src={IMAGES[theme]} alt={data.n} width={1280} height={896} className="pv-zoom h-full w-full object-cover"
            style={{ transform: `translateY(${hero * 0.35}px) scale(${1 + hero / 3000})` }} />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-foreground via-foreground/70 to-foreground/10" />
        <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 text-background"
          style={{ transform: `rotateX(${hero / 40}deg) translateZ(${-hero / 4}px)`, opacity: 1 - hero / 800, transformOrigin: "bottom" }}>
          <span className="w-fit rounded-full border border-background/30 bg-background/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] backdrop-blur">
            {data.c} · {data.t}
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-bold leading-[0.95] md:text-8xl" style={{ textShadow: "0 12px 40px oklch(0 0 0 / 0.45)" }}>{data.n}</h1>
          <p className="mt-4 max-w-xl text-lg text-background/85 md:text-xl">{copy.tagline}</p>
          {data.v > 0 && (
            <div className="pv-float mt-6 flex w-fit items-center gap-3 rounded-2xl border border-background/25 bg-background/15 px-4 py-3 text-sm shadow-glow backdrop-blur-md">
              <Stars r={data.r} />
              <span className="font-semibold">{data.r.toFixed(1)}</span>
              <span className="text-background/80">· {data.v} recensioni Google</span>
            </div>
          )}
          <div className="mt-8 hidden flex-wrap gap-3 md:flex">
            {wa && <Button asChild size="lg" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{copy.cta}</a></Button>}
            <Button asChild size="lg" variant="secondary"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
          </div>
          <a href="#storia" className="mx-auto mt-10 animate-bounce text-background/70" aria-label="Scorri"><ChevronDown className="h-7 w-7" /></a>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x px-2 py-8 text-center">
          <div><p className="font-display text-3xl font-bold">{data.v > 0 ? data.r.toFixed(1) : "★"}</p><p className="text-xs text-muted-foreground">Voto Google</p></div>
          <div><p className="font-display text-3xl font-bold">{data.v || "—"}</p><p className="text-xs text-muted-foreground">Recensioni</p></div>
          <div><p className="truncate px-2 font-display text-3xl font-bold">{data.t.split(" ")[0]}</p><p className="text-xs text-muted-foreground">Ti aspettiamo</p></div>
        </div>
      </section>

      {/* STORIA */}
      <section id="storia" className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
        <Reveal>
          <Eyebrow>Chi siamo</Eyebrow>
          <h2 className="mt-2 text-3xl font-bold md:text-5xl">La nostra passione, ogni giorno.</h2>
          <p className="mt-5 text-lg text-muted-foreground">{extra.story}</p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
            {[[Award, "Qualità"], [Heart, "Passione"], [Sparkles, "Cura"]].map(([I, t]) => {
              const Icon = I as typeof Award;
              return <div key={t as string} className="rounded-xl border bg-card p-3 text-center"><Icon className="mx-auto h-5 w-5 text-primary" /><p className="mt-1 font-medium">{t as string}</p></div>;
            })}
          </div>
        </Reveal>
        <Reveal delay={150}>
          <Tilt className="relative">
            <img src={IMAGES[theme]} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-glow" />
            <div className="absolute -bottom-5 -left-3 rounded-2xl border bg-card px-5 py-4 shadow-card" style={{ transform: "translateZ(70px)" }}>
              <p className="font-display text-2xl font-bold">{data.n}</p><p className="text-xs text-muted-foreground">{data.c}</p>
            </div>
          </Tilt>
        </Reveal>
      </section>

      {/* SERVIZI 3D */}
      <section className="bg-muted/40 px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal><Eyebrow>Perché sceglierci</Eyebrow><h2 className="mt-2 max-w-xl text-3xl font-bold md:text-4xl">Tutto quello che ti serve, a due passi da te.</h2></Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {copy.services.map((s, i) => (
              <Reveal key={s} delay={i * 120}>
                <Tilt className="h-full rounded-3xl border bg-card p-7 shadow-card">
                  <span className="font-display text-5xl font-bold text-primary/25">0{i + 1}</span>
                  <h3 className="mt-6 flex items-center gap-2 text-xl font-semibold"><Check className="h-5 w-5 text-primary" />{s}</h3>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* MENU */}
      <section id="menu" className="mx-auto max-w-4xl px-5 py-20">
        <Reveal className="text-center"><Eyebrow>{extra.menuTitle}</Eyebrow><h2 className="mt-2 text-3xl font-bold md:text-5xl">Scegli cosa ti va</h2></Reveal>
        <div className="mt-8 flex justify-center gap-2 overflow-x-auto">
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`rounded-full border px-5 py-2 text-sm font-medium transition ${tab === i ? "border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card"}`}>{t}</button>
          ))}
        </div>
        <div key={tab} className="pv-reveal pv-in mt-8 grid gap-4" style={{ perspective: "900px" }}>
          {(extra.menu[tabs[tab] ?? ""] ?? []).map((it) => (
            <Tilt key={it.name} className="flex items-start justify-between gap-4 rounded-2xl border bg-card p-5 shadow-card">
              <div><h3 className="font-semibold">{it.name}</h3><p className="text-sm text-muted-foreground">{it.desc}</p></div>
              <span className="whitespace-nowrap font-display text-lg font-bold text-primary">{it.price}</span>
            </Tilt>
          ))}
        </div>
      </section>

      {/* RATING */}
      {data.v > 0 && (
        <section className="relative overflow-hidden bg-primary px-5 py-20 text-primary-foreground">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-start gap-3 md:flex-row md:items-end md:justify-between">
            <p className="font-display text-8xl font-bold leading-none md:text-9xl" style={{ textShadow: "0 20px 40px oklch(0 0 0 / 0.25)" }}>{data.r.toFixed(1)}<span className="text-3xl opacity-70">/5</span></p>
            <p className="max-w-sm text-lg opacity-90">Il voto medio di {data.v} clienti che ci hanno recensito su Google.</p>
          </Reveal>
        </section>
      )}

      {/* RECENSIONI */}
      <section id="recensioni" className="mx-auto max-w-6xl px-5 py-20">
        <Reveal><Eyebrow>Dicono di noi</Eyebrow><h2 className="mt-2 text-3xl font-bold md:text-4xl">Le parole dei clienti</h2></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {extra.reviews.map((r, i) => (
            <Reveal key={r.name} delay={i * 120}>
              <Tilt className="h-full rounded-3xl border bg-card p-6 shadow-card">
                <Quote className="h-8 w-8 text-primary/40" />
                <p className="mt-3">{r.text}</p>
                <div className="mt-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{r.name[0]}</span>
                  <div><p className="text-sm font-semibold">{r.name}</p><Stars r={5} /></div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-muted/40 px-5 py-20">
        <div className="mx-auto max-w-3xl">
          <Reveal><Eyebrow>Domande frequenti</Eyebrow><h2 className="mt-2 text-3xl font-bold">Hai qualche dubbio?</h2></Reveal>
          <div className="mt-8 space-y-3">
            {extra.faq.map(([q, a], i) => (
              <div key={q} className="rounded-2xl border bg-card">
                <button className="flex w-full items-center justify-between p-5 text-left font-semibold" onClick={() => setFaq(faq === i ? null : i)}>
                  {q}<ChevronDown className={`h-5 w-5 transition ${faq === i ? "rotate-180" : ""}`} />
                </button>
                {faq === i && <p className="px-5 pb-5 text-muted-foreground">{a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTATTI */}
      <section id="contatti" className="mx-auto grid max-w-6xl gap-8 px-5 py-20 md:grid-cols-2">
        <Reveal>
          <Eyebrow>Contatti</Eyebrow>
          <h2 className="mt-2 text-3xl font-bold">Dove trovarci</h2>
          <ul className="mt-6 space-y-4">
            <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-primary" />{data.a}</li>
            {data.p && <li className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-primary" /><a href={`tel:${tel}`} className="underline-offset-4 hover:underline">{data.p}</a></li>}
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-primary" />Orari aggiornati sulla scheda Google</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Come arrivare</a></Button>
            {data.m && <Button asChild variant="ghost"><a href={data.m} target="_blank" rel="noreferrer">Vedi su Google Maps</a></Button>}
          </div>
        </Reveal>
        <Reveal delay={150}>
          <Tilt><iframe title="Mappa" src={mapSrc} className="h-80 w-full rounded-3xl border shadow-card" loading="lazy" /></Tilt>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <Reveal>
          <Tilt className="mx-auto max-w-5xl rounded-3xl bg-foreground p-10 text-center text-background shadow-glow md:p-16">
            <h2 className="font-display text-3xl font-bold md:text-5xl">Ti aspettiamo da {data.n}</h2>
            <p className="mx-auto mt-3 max-w-md text-background/75">{copy.tagline}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {wa && <Button asChild size="lg" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{copy.cta}</a></Button>}
              {tel && <Button asChild size="lg" variant="secondary"><a href={`tel:${tel}`}><Phone />Chiama ora</a></Button>}
            </div>
          </Tilt>
        </Reveal>
      </section>

      <footer className="border-t px-5 py-8 text-center text-sm text-muted-foreground">
        Bozza realizzata per {data.n}. Vuoi metterla online con il tuo dominio? Rispondi al messaggio su WhatsApp.
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        {tel && <Button asChild className="flex-1" variant="secondary"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
        {wa ? (
          <Button asChild className="flex-1" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>
        ) : (
          <Button asChild className="flex-1"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
        )}
      </div>
    </div>
  );
}
