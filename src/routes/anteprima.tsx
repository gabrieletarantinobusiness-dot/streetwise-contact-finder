import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { MapPin, Phone, Star, Clock, MessageCircle, Navigation, Check, Quote, ChevronDown, Award, Heart, Sparkles, Instagram, Facebook, CalendarDays, Bot, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ENGINE, previewDesign, calUrl, typebotUrl, socialProof, assistantReply, openStatus, strengths } from "@/lib/site-engine";
import { decodePreview, estimateLocalDemand, THEME_COPY, themeFor, type PreviewTheme } from "@/lib/site-preview";
import food from "@/assets/preview-food.jpg";
import beauty from "@/assets/preview-beauty.jpg";
import health from "@/assets/preview-health.jpg";
import craft from "@/assets/preview-craft.jpg";
import food2 from "@/assets/preview-food-2.jpg";
import beauty2 from "@/assets/preview-beauty-2.jpg";
import health2 from "@/assets/preview-health-2.jpg";
import craft2 from "@/assets/preview-craft-2.jpg";

const IMAGES: Record<PreviewTheme, string[]> = { food: [food, food2], beauty: [beauty, beauty2], health: [health, health2], craft: [craft, craft2] };

type Item = { name: string; desc: string; price: string };
const EXTRA: Record<PreviewTheme, {
  story: string; menuTitle: string; menu: Record<string, Item[]>;
  faq: [string, string][];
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
    faq: [["Serve prenotare?", "Consigliamo di prenotare per garantirti l'orario che preferisci."], ["Che prodotti usate?", "Solo linee professionali."], ["Fate pacchetti regalo?", "Sì, chiedici le gift card."]],
  },
  health: {
    story: "Competenza, ascolto e attenzione alla persona. Ti accompagniamo con un percorso chiaro e personalizzato.",
    menuTitle: "Servizi",
    menu: {
      Visite: [{ name: "Prima visita", desc: "Valutazione completa", price: "su richiesta" }, { name: "Controllo", desc: "Follow-up periodico", price: "su richiesta" }],
      Percorsi: [{ name: "Percorso personalizzato", desc: "Piano su misura per i tuoi obiettivi", price: "su richiesta" }],
    },
    faq: [["Come prenoto?", "Chiamaci o scrivici su WhatsApp."], ["Avete orari flessibili?", "Sì, anche in fascia serale su richiesta."], ["Dove vi trovo?", "Trovi indirizzo e mappa qui sotto."]],
  },
  craft: {
    story: "Esperienza sul campo, materiali affidabili e preventivi chiari. Interveniamo rapidamente e lavoriamo con cura.",
    menuTitle: "Servizi",
    menu: {
      Interventi: [{ name: "Riparazioni", desc: "Rapide e garantite", price: "su preventivo" }, { name: "Installazioni", desc: "Lavoro a regola d'arte", price: "su preventivo" }],
      Assistenza: [{ name: "Urgenze", desc: "Interventi in giornata in zona", price: "su preventivo" }],
    },
    faq: [["Il preventivo è gratuito?", "Sì, sempre."], ["Venite in zona?", "Copriamo la città e i dintorni."], ["Lavori garantiti?", "Tutti i nostri interventi sono garantiti."]],
  },
};

const STORY: Record<PreviewTheme, [string, string][]> = {
  food: [["Dove tutto è cominciato", "Una cucina piccola, una ricetta di famiglia e la voglia di portare a {city} il gusto di casa."], ["Le mani in pasta", "Impasti a lunga lievitazione, ingredienti scelti ogni mattina dai fornitori del territorio."], ["Oggi", "Un punto di ritrovo per famiglie, amici e chi cerca un piatto fatto come si deve."]],
  beauty: [["L'inizio", "Una passione nata presto e un sogno: un salone dove sentirsi a casa a {city}."], ["La formazione", "Corsi continui e prodotti professionali per restare sempre aggiornati."], ["Oggi", "Un team affiatato che si prende cura di ogni cliente come se fosse l'unico."]],
  health: [["La vocazione", "Il desiderio di prendersi cura delle persone di {city} con competenza e ascolto."], ["La crescita", "Strumenti moderni e aggiornamento costante per offrire il meglio."], ["Oggi", "Un punto di riferimento per chi cerca professionalità e attenzione."]],
  craft: [["Il primo intervento", "Una cassetta degli attrezzi e la voglia di fare un lavoro fatto bene a {city}."], ["L'esperienza", "Anni sul campo, migliaia di interventi e clienti che tornano."], ["Oggi", "Rapidità, preventivi chiari e lavori garantiti, ogni giorno."]],
};

export const Route = createFileRoute("/anteprima")({
  validateSearch: (s: Record<string, unknown>) => ({
    d: typeof s["d"] === "string" ? s["d"] : "",
    pg: s["pg"] === "storia" || s["pg"] === "menu" ? (s["pg"] as "storia" | "menu") : undefined,
  }),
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

function Reveal({ children, className = "", delay = 0, from = "up" }: { children: ReactNode; className?: string; delay?: number; from?: "up" | "left" | "right" | "zoom" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add("pv-in"); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting || (e && e.boundingClientRect.top < 0)) { el.classList.add("pv-in"); io.disconnect(); } }, { threshold: 0, rootMargin: "0px 0px 15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`pv-reveal pv-from-${from} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

function Tilt({ children, className = "", max = 16 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (x: number, y: number) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (x - r.left) / r.width - 0.5, py = (y - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg) scale(1.03)`;
    el.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; };
  return (
    <div ref={ref} className={`pv-tilt pv-glare ${className}`}
      onPointerMove={(e) => move(e.clientX, e.clientY)} onPointerLeave={reset} onPointerUp={reset}>
      {children}
    </div>
  );
}

function Spot({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`pv-spot ${className}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--sx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--sy", `${e.clientY - r.top}px`); }}>
      {children}
    </div>
  );
}

function Counter({ to, decimals = 0 }: { to: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / 1600);
        setV(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v.toFixed(decimals)}</span>;
}

function SplitTitle({ text }: { text: string }) {
  return (
    <span aria-label={text}>
      {text.split(" ").map((w, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {Array.from(w).map((ch, ci) => (
            <span key={ci} aria-hidden className="pv-letter" style={{ animationDelay: `${300 + (wi * 6 + ci) * 45}ms` }}>{ch}</span>
          ))}
          <span>&nbsp;</span>
        </span>
      ))}
    </span>
  );
}

function Stars({ r }: { r: number }) {
  return <div className="flex text-warning">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(r) ? "fill-current" : "opacity-40"}`} />)}</div>;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{children}</p>;
}

const DAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

function PreviewPage() {
  const { d, pg } = Route.useSearch();
  const navigate = useNavigate();
  const [curtain, setCurtain] = useState(false);
  const page = pg ?? "home";
  const go = (to: "home" | "storia" | "menu", hash?: string) => {
    if (to === page && !hash) return;
    setCurtain(true);
    setTimeout(() => {
      navigate({ to: "/anteprima", search: { d, pg: to === "home" ? undefined : to } }).then(() => {
        if (hash) document.getElementById(hash)?.scrollIntoView(); else window.scrollTo(0, 0);
        setTimeout(() => setCurtain(false), 80);
      });
    }, 550);
  };
  const data = decodePreview(d);
  const [tab, setTab] = useState(0);
  const [faq, setFaq] = useState<number | null>(0);
  const [scrollY, setScrollY] = useState(0);
  const [slide, setSlide] = useState(0);
  const [today, setToday] = useState<string | null>(null);
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });
  const [bookOpen, setBookOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useState<{ me: boolean; t: string }[]>([]);
  const [ask, setAsk] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [req, setReq] = useState({ name: "", when: "", msg: "" });
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const on = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", on, { passive: true });
    setToday(DAYS[new Date().getDay()] ?? null);
    return () => window.removeEventListener("scroll", on);
  }, []);
  const photos = data?.ph?.length ? data.ph : null;
  useEffect(() => {
    if (!photos || photos.length < 2) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % photos.length), 5000);
    return () => clearInterval(t);
  }, [photos]);

  if (!data) return <p className="p-10 text-center text-muted-foreground">Anteprima non valida.</p>;
  const theme = themeFor(data.c);
  const design = previewDesign(data);
  const ai = data.ai;
  const copy = ai ? { ...THEME_COPY[theme], tagline: ai.tagline, services: ai.services } : THEME_COPY[theme];
  const extra = ai ? { story: ai.story, menuTitle: ai.menuTitle, menu: Object.fromEntries(ai.menu.map((s) => [s.title, s.items])), faq: ai.faq.map((f) => [f.q, f.a] as [string, string]) } : EXTRA[theme];
  const story: [string, string][] = ai ? ai.timeline.map((s) => [s.title, s.text]) : STORY[theme];
  const nameHash = Array.from(data.n).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const gallery = photos ?? (nameHash % 2 ? [...IMAGES[theme]].reverse() : IMAGES[theme]);
  const proof = socialProof(data);
  const cal = calUrl(ENGINE.calLink);
  const bot = typebotUrl(ENGINE.typebotId);
  const book = () => { if (cal || !(wa || tel)) setBookOpen(true); else window.open(wa ?? `tel:${tel}`, wa ? "_blank" : "_self", "noopener"); };
  const send = () => { const q = ask.trim(); if (!q) return; setChat((c) => [...c, { me: true, t: q }, { me: false, t: assistantReply(data, q) }]); setAsk(""); };
  const tabs = Object.keys(extra.menu);
  const loss = estimateLocalDemand(data.c, data.t);
  const town = (data.t.split(",")[0] ?? data.t).trim() || "zona";
  const localTaglines: Record<PreviewTheme, string> = {
    food: `Sapori autentici a ${town}, ogni giorno.`,
    beauty: `Il tuo momento di bellezza a ${town}.`,
    health: `Professionalità e cura per te, a ${town}.`,
    craft: `Interventi rapidi a ${town}, lavoro garantito.`,
  };
  const heroText = ai?.headline ? <><span className="block font-display text-2xl font-semibold tracking-tight md:text-3xl">{ai.headline}</span><span className="mt-2 block">{ai.subheadline ?? data.s ?? ai.tagline}</span></> : data.s ?? (ai ? ai.tagline : localTaglines[theme]);
  const tel = data.p?.replace(/\s/g, "");
  const wa = tel ? `https://wa.me/${tel.replace(/^\+/, "").replace(/^(?!39)/, "39")}` : undefined;
  const directions = `https://www.openstreetmap.org/?mlat=${data.lat}&mlon=${data.lng}#map=16/${data.lat}/${data.lng}`;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${data.lng-0.01},${data.lat-0.006},${data.lng+0.01},${data.lat+0.006}&layer=mapnik&marker=${data.lat},${data.lng}`;
  const progress = typeof document === "undefined" ? 0 : Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
  const todayLine = today ? data.h?.find((l) => l.toLowerCase().startsWith(today)) : undefined;
  const live = now ? openStatus(data.h, now) : null;
  const perks = strengths(data);
  const reqText = `Ciao ${data.n}, sono ${req.name || "…"}.${req.when ? ` Vorrei ${theme === "food" ? "prenotare per" : "un appuntamento il"} ${req.when}.` : ""} ${req.msg}`.trim();
  const imageHero = design.hero === "immersive" || design.hero === "poster";
  const badgeTone = imageHero ? "border-preview-hero/25 bg-preview-hero/15 text-preview-hero backdrop-blur-md" : "bg-card text-card-foreground shadow-card";
  const heroBadges = (
    <div className={`mt-6 flex flex-wrap gap-3 ${design.hero === "poster" ? "justify-center" : ""}`}>
      {data.v > 0 && <div className={`pv-float flex w-fit items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${badgeTone}`}><Stars r={data.r} /><span className="font-semibold">{data.r.toFixed(1)}</span><span className="opacity-80">· {data.v} recensioni</span></div>}
      {live ? <div className={`flex w-fit items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${badgeTone}`}><span className="relative flex h-2.5 w-2.5"><span className={`absolute inset-0 rounded-full ${live.open ? "animate-ping bg-success" : ""}`} /><span className={`relative h-2.5 w-2.5 rounded-full ${live.open ? "bg-success" : "bg-warning"}`} /></span>{live.label}</div>
        : todayLine && <div className={`flex w-fit items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${badgeTone}`}><span className="h-2.5 w-2.5 rounded-full bg-success" />Oggi: {todayLine.split(": ").slice(1).join(": ") || todayLine}</div>}
    </div>
  );
  const heroActions = (
    <div className={`pv-drop mt-8 flex flex-wrap gap-3 ${design.hero === "poster" ? "justify-center" : ""}`} style={{ animationDelay: "1100ms" }}>
      <Button size="lg" className="pv-shine shadow-glow" onClick={book}><CalendarDays />{copy.cta}</Button>
      {wa && <Button asChild size="lg" variant="whatsapp" className="pv-shine"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
      <Button asChild size="lg" variant="secondary" className="hidden md:inline-flex"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
    </div>
  );

  return (
    <div className={`pv-glass-bg pv-design-${design.id} pv-font-${design.font} pv-smooth min-h-screen overflow-x-hidden bg-background pb-24 text-foreground md:pb-0`} style={design.palette as CSSProperties}
      onPointerMove={(e) => setMouse({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight })}>
      <div className="fixed inset-x-0 top-0 z-30 h-1 origin-left bg-gradient-to-r from-primary to-accent" style={{ transform: `scaleX(${progress})` }} />
      <header className={`fixed inset-x-0 top-0 z-20 transition-all duration-500 ${scrollY > 40 ? "border-b bg-background/80 text-foreground backdrop-blur" : design.hero === "immersive" || design.hero === "poster" ? "bg-transparent text-preview-hero" : "border-b bg-background/75 text-foreground backdrop-blur"}`}>
        <div className={`mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 transition-all duration-500 ${scrollY > 40 ? "py-2" : "py-4"}`}>
          <span className="truncate font-display text-lg font-bold">{data.n}</span>
          <nav className="hidden gap-6 text-sm md:flex">
            {([["home", "Home"], ["storia", "La nostra storia"], ["menu", extra.menuTitle]] as const).map(([k, l]) => (
              <button key={k} onClick={() => go(k)} className={`pv-link ${page === k ? "font-bold text-primary" : ""}`}>{l}</button>
            ))}
            <button onClick={() => go("home", "contatti")} className="pv-link">Contatti</button>
          </nav>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" className="pv-pulse" onClick={book}><CalendarDays />Prenota</Button>
            {tel && <Button asChild size="sm" variant="secondary" className="hidden sm:inline-flex"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
          </div>
        </div>
      </header>

      {/* TRANSIZIONE TRA PAGINE */}
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-50 grid place-items-center bg-primary text-primary-foreground transition-transform duration-500 ease-[cubic-bezier(.77,0,.18,1)] ${curtain ? "translate-y-0" : "-translate-y-full"}`}>
        <span className={`font-display text-3xl font-bold transition-all duration-500 ${curtain ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>{data.n}</span>
      </div>

      {/* MENU MOBILE TRA PAGINE */}
      <div className="fixed inset-x-3 top-14 z-20 flex justify-center gap-1 md:hidden">
        <div className="flex gap-1 rounded-full border bg-background/85 p-1 text-xs shadow-card backdrop-blur">
          {([["home", "Home"], ["storia", "Storia"], ["menu", extra.menuTitle]] as const).map(([k, l]) => (
            <button key={k} onClick={() => go(k)} className={`rounded-full px-3 py-1.5 font-medium transition ${page === k ? "bg-primary text-primary-foreground" : ""}`}>{l}</button>
          ))}
        </div>
      </div>

      {page === "storia" ? (
        <div key="storia" className="pv-page-in">
          <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden px-5 pb-16 pt-32 text-preview-hero">
            <img src={gallery[1 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-preview-shade via-preview-shade/60 to-preview-shade/10" />
            <div className="mx-auto w-full max-w-5xl"><Eyebrow>La nostra storia</Eyebrow><h1 className="mt-3 font-display text-5xl font-bold md:text-7xl"><SplitTitle text={data.n} /></h1><p className="mt-4 max-w-xl text-lg opacity-90">{data.s ?? extra.story}</p></div>
          </section>
          <section className="mx-auto max-w-4xl px-5 py-24">
            <div className="relative border-l-2 border-primary/30 pl-8">
              {story.map(([title, text], i) => (
                <Reveal key={title} from={i % 2 ? "right" : "left"} delay={i * 100} className="relative mb-14">
                  <span className="absolute -left-[41px] top-1 grid h-5 w-5 place-items-center rounded-full bg-primary shadow-glow"><span className="h-2 w-2 rounded-full bg-primary-foreground" /></span>
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">Capitolo {i + 1}</p>
                  <h3 className="mt-1 font-display text-2xl font-bold md:text-3xl">{title}</h3>
                  <p className="mt-2 text-muted-foreground">{text.replace("{city}", data.t || "città")}</p>
                  {gallery[i + 2] && <Tilt max={8} className="mt-5 overflow-hidden rounded-2xl shadow-card"><img src={gallery[i + 2]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-56 w-full object-cover" /></Tilt>}
                </Reveal>
              ))}
            </div>
            <p className="text-center text-xs text-muted-foreground">Testo di esempio: la storia vera la scriviamo insieme a te.</p>
            <div className="mt-10 text-center"><Button size="lg" onClick={() => go("menu")}>Scopri il nostro {extra.menuTitle.toLowerCase()} →</Button></div>
          </section>
        </div>
      ) : page === "menu" ? (
        <div key="menu" className="pv-page-in">
          <section className="relative isolate overflow-hidden px-5 pb-16 pt-32 text-center text-preview-hero">
            <img src={gallery[2 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-preview-shade/70" />
            <Eyebrow>{extra.menuTitle}</Eyebrow><h1 className="mt-3 font-display text-5xl font-bold md:text-7xl"><SplitTitle text={extra.menuTitle} /></h1>
            <div className="mt-8 flex flex-wrap justify-center gap-2">{tabs.map((t) => <a key={t} href={`#m-${t}`} className="rounded-full border border-preview-hero/40 px-4 py-1.5 text-sm transition hover:bg-preview-hero hover:text-preview-shade">{t}</a>)}</div>
          </section>
          <div className="mx-auto max-w-4xl px-5 py-20">
            {tabs.map((t, ti) => (
              <section key={t} id={`m-${t}`} className="mb-16 scroll-mt-24">
                <Reveal from="left"><h2 className="flex items-center gap-4 font-display text-3xl font-bold">{t}<span className="h-px flex-1 bg-gradient-to-r from-primary to-transparent" /></h2></Reveal>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {(extra.menu[t] ?? []).map((it, i) => (
                    <Reveal key={it.name} from="zoom" delay={i * 110}>
                      <Tilt max={10}><div className="group flex h-full gap-4 overflow-hidden rounded-2xl border bg-card p-3 shadow-card">
                        <img src={gallery[(ti + i) % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-24 w-24 shrink-0 rounded-xl object-cover transition duration-700 group-hover:scale-110 group-hover:rotate-3" />
                        <div className="flex flex-1 flex-col"><div className="flex items-start justify-between gap-2"><p className="font-semibold">{it.name}</p><span className="font-display font-bold text-primary">{it.price}</span></div><p className="mt-1 text-sm text-muted-foreground">{it.desc}</p></div>
                      </div></Tilt>
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
            <p className="text-center text-xs text-muted-foreground">Voci e prezzi di esempio: il listino vero lo inseriamo insieme.</p>
          </div>
        </div>
      ) : (<div key="home" className="pv-page-in">
      {/* HERO: quattro art direction stabili per attività */}
      <section className="relative isolate overflow-hidden" style={{ perspective: "1200px" }}>
        {design.hero === "split" ? (
          <div className="mx-auto grid min-h-[92svh] max-w-6xl items-center gap-12 px-5 pb-20 pt-32 md:grid-cols-[1.05fr_.95fr]">
            <div>
              <Eyebrow>{data.c} · {data.t}</Eyebrow>
              <h1 className="mt-5 font-display text-5xl font-bold leading-[0.98] md:text-7xl"><SplitTitle text={data.n} /></h1>
              <p className="pv-drop mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">{heroText}</p>
              {heroBadges}{heroActions}
            </div>
            <Tilt max={7} className="relative">
              <div className="absolute -inset-5 -z-10 rotate-3 rounded-[var(--radius)] bg-primary/15" />
              <img src={gallery[0]} alt={data.n} referrerPolicy="no-referrer" className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover shadow-glow" />
              <p className="absolute bottom-5 left-5 rounded-full bg-background/90 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-foreground backdrop-blur">{town}</p>
            </Tilt>
          </div>
        ) : design.hero === "editorial" ? (
          <div className="mx-auto max-w-7xl px-5 pb-16 pt-32 md:pt-40">
            <div className="grid items-end gap-8 md:grid-cols-[1.5fr_1fr]">
              <div><Eyebrow>{data.c} · {data.t}</Eyebrow><h1 className="mt-5 font-display text-6xl font-bold leading-[0.9] md:text-8xl"><SplitTitle text={data.n} /></h1></div>
              <p className="pv-drop max-w-md text-lg leading-relaxed text-muted-foreground">{heroText}</p>
            </div>
            {heroActions}
            <div className="relative mt-12 overflow-hidden rounded-[var(--radius)]">
              <img src={gallery[0]} alt={data.n} referrerPolicy="no-referrer" className="pv-kenburns h-[52svh] min-h-80 w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-preview-shade/55 to-transparent" />
              <p className="absolute bottom-5 left-5 font-display text-lg font-semibold text-preview-hero md:text-2xl">{data.a}</p>
            </div>
            {heroBadges}
          </div>
        ) : (
          <>
            <div className="absolute inset-0 -z-10 overflow-hidden">
              {gallery.map((src, i) => <img key={src} src={src} alt={i === 0 ? data.n : ""} referrerPolicy="no-referrer" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ${i === slide ? "pv-kenburns opacity-100" : "opacity-0"}`} style={{ translate: `${(mouse.x - 0.5) * -24}px ${(mouse.y - 0.5) * -24}px` }} />)}
            </div>
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-preview-shade via-preview-shade/60 to-preview-shade/20" />
            <div className="pv-orb pointer-events-none absolute -left-20 top-1/4 -z-10 h-72 w-72 rounded-full bg-primary/40 blur-3xl" />
            <div className="pv-orb pointer-events-none absolute -right-16 bottom-10 -z-10 h-80 w-80 rounded-full bg-accent/40 blur-3xl" />
            <div className={`mx-auto flex min-h-[100svh] max-w-6xl flex-col px-5 pb-16 pt-28 text-preview-hero ${design.hero === "poster" ? "items-center justify-center text-center" : "justify-end"}`}>
              <span className="pv-drop w-fit rounded-full border border-preview-hero/30 bg-preview-hero/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] backdrop-blur">{data.c} · {data.t}</span>
              <h1 className="mt-4 max-w-4xl font-display text-5xl font-bold leading-[0.95] md:text-8xl" style={{ textShadow: "0 12px 40px oklch(0 0 0 / 0.45)" }}><SplitTitle text={data.n} /></h1>
              <p className="pv-drop mt-4 max-w-xl text-lg text-preview-hero/85 md:text-xl">{heroText}</p>
              {heroBadges}{heroActions}
              {gallery.length > 1 && <div className="mt-8 flex gap-2">{gallery.map((_, i) => <button key={i} aria-label={`Foto ${i + 1}`} onClick={() => setSlide(i)} className={`h-1.5 rounded-full bg-preview-hero transition-all duration-500 ${i === slide ? "w-10" : "w-3 opacity-40"}`} />)}</div>}
              <a href="#storia" className="mx-auto mt-10 animate-bounce text-preview-hero/70" aria-label="Scorri"><ChevronDown className="h-7 w-7" /></a>
            </div>
          </>
        )}
      </section>

      {/* BARRA RAPIDA */}
      <nav aria-label="Azioni rapide" className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 text-sm [scrollbar-width:none]">
          <button onClick={() => document.getElementById("menu")?.scrollIntoView()} className="shrink-0 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary">{extra.menuTitle}</button>
          {tel && <a href={`tel:${tel}`} className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Phone className="h-4 w-4" />Chiama</a>}
          <a href={directions} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Navigation className="h-4 w-4" />Indicazioni</a>
          <button onClick={() => document.getElementById("contatti")?.scrollIntoView()} className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Clock className="h-4 w-4" />Orari e contatti</button>
        </div>
      </nav>

      {/* MARQUEE */}
      <div className="hidden overflow-hidden md:block border-y bg-primary py-4 text-primary-foreground">
        <div className="pv-marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-bold">
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k} className="flex gap-10">{[data.n, ...copy.services, data.t.split(",")[0] ?? data.t].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<Sparkles className="h-5 w-5" /></span>)}</div>
          ))}
        </div>
      </div>

      {/* TRUST BAR */}
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x px-2 py-10 text-center">
          <div><p className="font-display text-4xl font-bold">{data.v > 0 ? <Counter to={data.r} decimals={1} /> : "—"}</p><p className="text-xs text-muted-foreground">{data.src === "osm" ? "Voto non disponibile" : "Voto salvato"}</p></div>
          <div><p className="font-display text-4xl font-bold">{data.v ? <Counter to={data.v} /> : "—"}</p><p className="text-xs text-muted-foreground">Recensioni</p></div>
          <div><p className="font-display text-4xl font-bold">{photos ? <Counter to={photos.length} /> : "100%"}</p><p className="text-xs text-muted-foreground">{photos ? "Foto reali" : "Passione"}</p></div>
        </div>
      </section>

      {/* STORIA */}
      <section id="storia" className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-24 md:grid-cols-2">
        <Reveal from="left">
          <Eyebrow>Chi siamo</Eyebrow>
          <h2 className="mt-2 text-3xl font-bold md:text-5xl">{data.n}: la nostra passione, ogni giorno.</h2>
          <p className="mt-5 text-lg text-muted-foreground">{data.s ? `${data.s} ${extra.story}` : extra.story}</p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
            {[[Award, "Qualità"], [Heart, "Passione"], [Sparkles, "Cura"]].map(([I, t], i) => {
              const Icon = I as typeof Award;
              return <Reveal key={t as string} from="zoom" delay={200 + i * 120}><div className="rounded-xl border bg-card p-3 text-center transition hover:-translate-y-1 hover:shadow-glow"><Icon className="pv-spin-slow mx-auto h-5 w-5 text-primary" /><p className="mt-1 font-medium">{t as string}</p></div></Reveal>;
            })}
          </div>
        </Reveal>
        <Reveal from="right" delay={150}>
          <Tilt className="relative">
            <img src={gallery[1] ?? gallery[0]} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-glow" />
            <div className="pv-float absolute -bottom-5 -left-3 rounded-2xl border bg-card px-5 py-4 shadow-card">
              <p className="font-display text-2xl font-bold">{data.n}</p><p className="text-xs text-muted-foreground">{data.c}</p>
            </div>
          </Tilt>
        </Reveal>
      </section>

      {/* GALLERIA 3D */}
      {gallery.length > 1 && (
        <section id="galleria" className="overflow-hidden bg-foreground py-24 text-background">
          <Reveal className="px-5 text-center"><Eyebrow>Galleria</Eyebrow><h2 className="mt-2 text-3xl font-bold md:text-5xl">Guarda dove ti aspettiamo</h2></Reveal>
          <div className="mt-14 flex h-[340px] items-center justify-center" style={{ perspective: "1400px" }}>
            <div className="pv-ring relative h-56 w-44 md:h-64 md:w-52" style={{ transformStyle: "preserve-3d" }}>
              {gallery.map((src, i) => (
                <img key={src} src={src} alt="" loading="lazy" referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full rounded-2xl object-cover shadow-glow"
                  style={{ transform: `rotateY(${(360 / gallery.length) * i}deg) translateZ(${gallery.length > 3 ? 260 : 200}px)`, backfaceVisibility: "hidden" }} />
              ))}
            </div>
          </div>
          <div className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 px-5 md:grid-cols-3">
            {gallery.map((src, i) => (
              <Reveal key={src} from="zoom" delay={i * 90} className={i === 0 ? "col-span-2 row-span-2" : ""}>
                <div className="group h-full overflow-hidden rounded-2xl">
                  <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square h-full w-full object-cover transition duration-700 group-hover:scale-110 group-hover:rotate-1" />
                </div>
              </Reveal>
            ))}
          </div>
          {photos && <p className="mt-6 text-center text-xs text-background/50">Foto salvate dell’attività</p>}
        </section>
      )}

      {/* LOST REVENUE PITCH */}
      <section aria-label="Clienti persi senza sito" className="relative bg-foreground px-3 py-16 md:px-6 md:py-20">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-destructive/40 bg-foreground text-background shadow-glow">
          <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
            <div className="p-6 md:p-8">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-destructive"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" /></span>Senza un sito web, in questo momento</p>
              <h2 className="mt-3 text-2xl font-bold leading-tight md:text-4xl">Ogni mese circa <span className="text-destructive">~{loss.lostCustomers} {loss.unit}</span> scelgono un concorrente al posto di {data.n}.</h2>
              <p className="mt-3 text-sm opacity-80 md:text-base">A {town} si fanno circa <b>{loss.searches.toLocaleString("it-IT")}</b> ricerche Google al mese per «{data.c.toLowerCase()}». Chi cerca guarda i risultati vicini, prova i siti che trova e prenota lì: chi non ha un sito semplicemente non viene scelto.</p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-background/15">
              {[["Ricerche al mese a " + town, loss.searches.toLocaleString("it-IT")], ["Ricerche nella tua zona", `~${loss.reach.toLocaleString("it-IT")}`], [`${loss.unit[0]?.toUpperCase()}${loss.unit.slice(1)} persi al mese`, `~${loss.lostCustomers}`], ["Fatturato perso all'anno", `€${loss.yearly.toLocaleString("it-IT")}`]].map(([k, v], i) => (
                <div key={k} className={`bg-foreground p-5 ${i === 3 ? "bg-destructive/20" : ""}`}><p className={`font-display text-2xl font-bold md:text-3xl ${i === 3 ? "text-destructive" : ""}`}>{v}</p><p className="mt-1 text-xs opacity-75">{k}</p></div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-background/15 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
            <p className="text-xs opacity-60">Stima indicativa: domanda media di settore per abitante a {town}, ~{Math.min(loss.competitors, 20)} concorrenti vicini, 40% delle ricerche va a chi ha un sito, spesa media €{loss.ticket}. Non sono dati reali dell'attività.</p>
            <Button size="sm" className="shrink-0 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => document.getElementById("contatti")?.scrollIntoView({ behavior: "smooth" })}>Voglio recuperarli →</Button>
          </div>
        </div>
      </section>
      {/* END LOST REVENUE PITCH */}



      {/* SERVIZI */}
      <section className="bg-muted/40 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal><Eyebrow>Perché sceglierci</Eyebrow><h2 className="mt-2 max-w-2xl text-3xl font-bold md:text-4xl">Cosa puoi trovare da {data.n}.</h2></Reveal>
          <div className={design.services === "bento" ? "mt-10 grid auto-rows-[minmax(11rem,auto)] gap-5 md:grid-cols-4" : design.services === "rows" ? "mt-10 border-t" : "mt-10 grid gap-5 md:grid-cols-3"}>
            {copy.services.map((s, i) => (
              <Reveal key={s} delay={i * 140} from={design.services === "rows" ? "left" : "zoom"} className={design.services === "bento" ? i === 0 ? "md:col-span-2 md:row-span-2" : "md:col-span-2" : ""}>
                <Tilt className={design.services === "rows" ? "pv-service-row flex h-full items-center justify-between gap-5 border-b px-2 py-8" : "pv-glass h-full rounded-[var(--radius)] p-7"}>
                  <span className={`font-display font-bold text-primary/30 ${design.services === "rows" ? "text-2xl" : "text-6xl"}`}>0{i + 1}</span>
                  <h3 className={`flex items-center gap-2 font-semibold ${design.services === "rows" ? "flex-1 text-2xl md:text-4xl" : "mt-6 text-xl"}`}>{design.services !== "rows" && <Check className="h-5 w-5 shrink-0 text-primary" />}{s}</h3>
                  {design.services === "rows" && <Check className="h-7 w-7 shrink-0 text-primary" />}
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* COME FUNZIONA (testi su misura) */}
      {ai?.steps && (
        <section aria-label="Come funziona" className="mx-auto max-w-6xl px-5 pt-20">
          <Eyebrow>Come funziona</Eyebrow>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius)] border bg-border md:grid-cols-3">
            {ai.steps.map((s, i) => (
              <li key={s.title} className="bg-card p-7">
                <Reveal delay={i * 120} from="up">
                  <span className="font-display text-sm font-semibold text-primary">0{i + 1}</span>
                  <p className="mt-3 font-display text-xl font-semibold tracking-tight">{s.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* PUNTI DI FORZA */}
      <section aria-label="Punti di forza" className="mx-auto max-w-6xl px-5 pt-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {perks.map((k, i) => (
            <Reveal key={k.title} delay={i * 110} from="up">
              <Spot className="pv-glass h-full rounded-[var(--radius)] p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/12 text-primary">{[<Award key="a" className="h-5 w-5" />, <Heart key="h" className="h-5 w-5" />, <Clock key="c" className="h-5 w-5" />, <Sparkles key="s" className="h-5 w-5" />][i % 4]}</span>
                <p className="mt-4 font-display text-lg font-semibold">{k.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{k.text}</p>
              </Spot>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MENU */}
      <section id="menu" className="mx-auto max-w-4xl px-5 py-24">
        <Reveal className="text-center"><Eyebrow>{extra.menuTitle}</Eyebrow><h2 className="mt-2 text-3xl font-bold md:text-5xl">Scopri {extra.menuTitle.toLowerCase()} di {data.n}</h2><p className="mt-2 text-xs text-muted-foreground">{ai ? "Prezzi indicativi: li confermiamo insieme." : "Esempio: il listino definitivo lo inseriamo insieme."}</p></Reveal>
        <div className="mt-8 flex justify-center gap-2 overflow-x-auto">
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`rounded-full border px-5 py-2 text-sm font-medium transition duration-300 ${tab === i ? "scale-110 border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card hover:scale-105"}`}>{t}</button>
          ))}
        </div>
        <div key={tab} className="mt-8 grid gap-3">
          {(extra.menu[tabs[tab] ?? ""] ?? []).map((it, i) => (
            <div key={it.name} className="pv-flip flex items-center justify-between gap-4 rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-card" style={{ animationDelay: `${i * 90}ms` }}>
              <div><p className="font-semibold">{it.name}</p><p className="text-sm text-muted-foreground">{it.desc}</p></div>
              <span className="shrink-0 font-display text-lg font-bold text-primary">{it.price}</span>
            </div>
          ))}
        </div>
      </section>

      {/* RECENSIONI */}
      <section id="recensioni" className="overflow-hidden bg-muted/40 py-24">
        <Reveal className="px-5 text-center">
          <Eyebrow>Recensioni</Eyebrow>
          <h2 className="mt-2 text-3xl font-bold md:text-5xl">Le ragioni per scegliere {data.n}</h2>
        </Reveal>
        <div className="mx-auto mt-12 grid max-w-6xl gap-5 px-5 md:grid-cols-3">
          {proof.map((r, i) => (
            <Reveal key={i} delay={i * 120} from="zoom" className={i === 0 ? "md:col-span-2" : ""}>
              <Spot className="pv-glass h-full rounded-3xl p-6 transition hover:-translate-y-1">
                <Quote className="h-6 w-6 text-primary/50" />
                <p className="mt-3 font-display text-lg font-semibold">{r.title}</p>
                <p className="mt-1 line-clamp-5 whitespace-pre-line text-sm text-muted-foreground">{r.text}</p>
                {r.r ? <div className="mt-3"><Stars r={r.r} /></div> : null}
              </Spot>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ORARI */}
      {data.h?.length ? (
        <section className="mx-auto max-w-3xl px-5 py-24">
          <Reveal className="text-center"><Eyebrow>Orari</Eyebrow><h2 className="mt-2 text-3xl font-bold md:text-5xl">Quando trovarci</h2></Reveal>
          <div className="mt-10 grid gap-2">
            {data.h.map((line, i) => {
              const isToday = !!today && line.toLowerCase().startsWith(today);
              const [day, ...rest] = line.split(": ");
              return (
                <Reveal key={line} from={i % 2 ? "right" : "left"} delay={i * 70}>
                  <div className={`flex items-center justify-between rounded-2xl border px-5 py-3 transition ${isToday ? "scale-[1.02] border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card"}`}>
                    <span className="font-semibold capitalize">{day}</span><span className="text-sm">{rest.join(": ")}</span>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-20">
        <Reveal className="text-center"><Eyebrow>Domande frequenti</Eyebrow><h2 className="mt-2 text-3xl font-bold">Hai qualche dubbio?</h2></Reveal>
        <div className="mt-8 grid gap-3">
          {extra.faq.map(([q, a], i) => (
            <Reveal key={q} delay={i * 90}>
              <button onClick={() => setFaq(faq === i ? null : i)} className="w-full rounded-2xl border bg-card p-5 text-left transition hover:shadow-card">
                <span className="flex items-center justify-between font-semibold">{q}<ChevronDown className={`h-5 w-5 transition-transform duration-500 ${faq === i ? "rotate-180" : ""}`} /></span>
                <span className={`grid transition-all duration-500 ${faq === i ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><span className="overflow-hidden text-sm text-muted-foreground">{a}</span></span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CONTATTI */}
      <section id="contatti" className="bg-muted/40 px-5 py-24">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2">
          <Reveal from="left">
            <Eyebrow>Contatti</Eyebrow>
            <h2 className="mt-2 text-3xl font-bold md:text-5xl">Vieni da {data.n}</h2>
            <div className="mt-6 grid gap-4">
              <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />{data.a}</p>
              {tel && <a href={`tel:${tel}`} className="flex items-center gap-3 hover:text-primary"><Phone className="h-5 w-5 text-primary" />{data.p}</a>}
              {todayLine && <p className="flex items-center gap-3"><Clock className="h-5 w-5 text-primary" />{todayLine}</p>}
              <div className="flex gap-3">
                {data.ig && <a href={data.ig} target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-full border bg-card p-3 transition hover:-translate-y-1 hover:rotate-12 hover:text-primary"><Instagram className="h-5 w-5" /></a>}
                {data.fb && <a href={data.fb} target="_blank" rel="noreferrer" aria-label="Facebook" className="rounded-full border bg-card p-3 transition hover:-translate-y-1 hover:-rotate-12 hover:text-primary"><Facebook className="h-5 w-5" /></a>}
              </div>
            </div>
            {wa && (
              <form className="pv-glass mt-8 grid gap-3 rounded-[var(--radius)] p-5" onSubmit={(e) => { e.preventDefault(); window.open(`${wa}?text=${encodeURIComponent(reqText)}`, "_blank", "noopener"); }}>
                <p className="font-display text-lg font-semibold">Richiesta rapida</p>
                <input required value={req.name} onChange={(e) => setReq({ ...req, name: e.target.value })} placeholder="Il tuo nome" aria-label="Il tuo nome" className="rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <input value={req.when} onChange={(e) => setReq({ ...req, when: e.target.value })} placeholder={theme === "food" ? "Quando? es. sabato sera, 4 persone" : "Quando ti farebbe comodo?"} aria-label="Quando" className="rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <textarea value={req.msg} onChange={(e) => setReq({ ...req, msg: e.target.value })} rows={2} placeholder="Scrivi la tua richiesta" aria-label="Messaggio" className="resize-none rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <Button type="submit" variant="whatsapp" className="pv-shine"><Send />Invia su WhatsApp</Button>
              </form>
            )}
          </Reveal>
          <Reveal from="right" delay={150}>
            <Tilt max={6} className="overflow-hidden rounded-3xl border shadow-card">
              <iframe title="Mappa" src={mapSrc} className="h-80 w-full" loading="lazy" />
            </Tilt>
          </Reveal>
        </div>
      </section>

      </div>)}

      {/* CTA */}
      <section className="relative isolate overflow-hidden px-5 py-28 text-center text-preview-hero">
        <img src={gallery[gallery.length - 1]} alt="" loading="lazy" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-preview-shade/75" />
        <Reveal from="zoom">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold md:text-6xl">{copy.cta}</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {wa && <Button asChild size="lg" variant="whatsapp" className="pv-shine pv-pulse"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />Scrivici su WhatsApp</a></Button>}
            {tel && <Button asChild size="lg" variant="secondary"><a href={`tel:${tel}`}><Phone />Chiama ora</a></Button>}
          </div>
        </Reveal>
      </section>
      <footer className="py-8 text-center text-xs text-muted-foreground">© {data.n} · {data.t}</footer>


      {/* PRENOTAZIONE (Cal.com) */}
      {bookOpen && (
        <div role="dialog" aria-label="Prenota" className="fixed inset-0 z-[60] grid place-items-center bg-foreground/50 p-4 backdrop-blur-sm" onClick={() => setBookOpen(false)}>
          <div className="pv-glass relative w-full max-w-3xl overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <button aria-label="Chiudi" onClick={() => setBookOpen(false)} className="absolute right-3 top-3 z-10 rounded-full bg-background/80 p-2"><X className="h-4 w-4" /></button>
            {cal ? <iframe title="Prenotazione" src={cal} className="h-[75vh] w-full border-0 bg-background" /> : (
              <div className="p-8 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-primary" />
                <h3 className="mt-3 font-display text-2xl font-bold">{copy.cta}</h3>
                <p className="mt-2 text-sm text-muted-foreground">Scegli il modo più comodo: ti confermiamo subito giorno e ora.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {wa && <Button asChild variant="whatsapp"><a href={`${wa}?text=${encodeURIComponent(`Ciao, vorrei prenotare da ${data.n}.`)}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
                  {tel && <Button asChild variant="secondary"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHAT IA (Typebot) */}
      <div className="fixed bottom-24 right-3 z-40 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
        {chatOpen && (
          <div role="dialog" aria-label="Assistente" className="pv-glass flex h-[28rem] w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground"><span className="flex items-center gap-2 text-sm font-semibold"><Bot className="h-4 w-4" />Assistente di {data.n}</span><button aria-label="Chiudi chat" onClick={() => setChatOpen(false)}><X className="h-4 w-4" /></button></div>
            {bot ? <iframe title="Chat" src={bot} className="flex-1 border-0 bg-background" /> : (<>
              <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
                <p className="w-fit max-w-[85%] rounded-2xl bg-muted px-3 py-2">Ciao! Chiedimi orari, indirizzo o come prenotare.</p>
                {chat.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 ${m.me ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}>{m.t}</p>)}
              </div>
              <form className="flex gap-2 border-t p-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <input aria-label="Messaggio" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Scrivi una domanda…" className="min-w-0 flex-1 rounded-full border bg-background px-3 text-sm" />
                <Button type="submit" size="icon" aria-label="Invia"><Send /></Button>
              </form>
            </>)}
          </div>
        )}
        <button aria-label="Apri chat" onClick={() => setChatOpen((o) => !o)} className="pv-pulse grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition hover:scale-110">
          {chatOpen ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
        </button>
      </div>

      {/* STICKY MOBILE */}
      <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-2 border-t bg-background/90 p-3 backdrop-blur md:hidden">
        {tel ? <Button asChild><a href={`tel:${tel}`}><Phone />Chiama</a></Button> : <Button asChild variant="outline"><a href={directions}><Navigation />Indicazioni</a></Button>}
        {wa ? <Button asChild variant="whatsapp" className="pv-shine"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button> : <Button asChild variant="secondary"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Mappa</a></Button>}
      </div>
    </div>
  );
}
