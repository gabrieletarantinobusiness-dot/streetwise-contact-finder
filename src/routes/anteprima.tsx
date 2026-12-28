import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties, type RefObject } from "react";
import { MapPin, Phone, Star, Clock, MessageCircle, Navigation, Check, Quote, ChevronDown, ChevronLeft, ChevronRight, Award, Heart, Sparkles, Instagram, Facebook, CalendarDays, Bot, X, Send, Menu, Users, Wrench, Hammer, Cog, Ruler, Drill, Settings, UtensilsCrossed, Pizza, ChefHat, Wine, Coffee, Soup, Scissors, Flower2, Brush, Droplet, Stethoscope, HeartPulse, Pill, Activity, Syringe, ShieldPlus, type LucideIcon } from "lucide-react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import { PreviewActivation } from "@/components/PreviewActivation";
import { useSearchAuth } from "@/components/AuthProvider";
import { ENGINE, previewDesign, calUrl, typebotUrl, socialProof, assistantReply, openStatus, strengths } from "@/lib/site-engine";
import { planFor, sectionsFor, sectorFor, type InfoBlock, type SectionId } from "@/lib/sectors";
import { decodePreview, estimateLocalDemand, themeFor, type PreviewTheme } from "@/lib/site-preview";
import food from "@/assets/preview-food.jpg";
import beauty from "@/assets/preview-beauty.jpg";
import health from "@/assets/preview-health.jpg";
import craft from "@/assets/preview-craft.jpg";
import food2 from "@/assets/preview-food-2.jpg";
import beauty2 from "@/assets/preview-beauty-2.jpg";
import health2 from "@/assets/preview-health-2.jpg";
import craft2 from "@/assets/preview-craft-2.jpg";
import craft3 from "@/assets/preview-craft-3.jpg";
import food3 from "@/assets/preview-food-3.jpg";

import foodVideo from "@/assets/preview-food.mp4.asset.json";
import beautyVideo from "@/assets/preview-beauty.mp4.asset.json";
import healthVideo from "@/assets/preview-health.mp4.asset.json";
import craftVideo from "@/assets/preview-craft.mp4.asset.json";

/** Calm, light mood loops from the MotionSites free backgrounds (motionsites.ai/backgrounds; usable in client sites, URLs checked). */
const MOOD_VIDEOS: Record<PreviewTheme, string> = {
  food: "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/6b0bd33e-2a03-471d-b61d-3d49f25ca16f.mp4", // Golden Stairwell
  beauty: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260815_034306_b4af8200-cdba-4dc8-b46d-ba7eb9c68c44.mp4", // Mossy Islets
  health: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260815_034306_165449ef-7d2e-4e81-850f-1939c5cb442d.mp4", // Blue Silk
  craft: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261029_084140_0b1278a9-189f-4d9e-9a36-00f6a21e4788.mp4", // Lone Tree
};
const VIDEOS: Record<PreviewTheme, string> = { food: foodVideo.url, beauty: beautyVideo.url, health: healthVideo.url, craft: craftVideo.url };
const PreviewScrollContainer = createContext<RefObject<HTMLElement | null> | undefined>(undefined);
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
function usePreviewScroll(options: NonNullable<Parameters<typeof useScroll>[0]> = {}) {
  const container = useContext(PreviewScrollContainer);
  return useScroll({ ...options, ...(container ? { container } : {}) });
}
const STAFF: Record<PreviewTheme, [string, string][]> = {
  food: [["Il titolare", "Sceglie le materie prime e segue ogni piatto."], ["In cucina", "Preparazioni fresche, ogni giorno."], ["In sala", "Ti accoglie e ti consiglia cosa provare."]],
  beauty: [["La titolare", "Cura ogni cliente come fosse l’unica."], ["Il team", "Tecniche aggiornate e prodotti selezionati."], ["Accoglienza", "Appuntamenti puntuali, niente attese."]],
  health: [["Il titolare", "Ascolta, spiega e ti segue nel tempo."], ["Lo staff", "Professionisti aggiornati e attenti."], ["Segreteria", "Ti aiuta con orari e appuntamenti."]],
  craft: [["Il titolare", "Diagnosi chiara e preventivo prima di iniziare."], ["I tecnici", "Attrezzatura moderna e lavoro pulito."], ["Accettazione", "Ti aggiorna su tempi e stato del lavoro."]],
};

/** Muted looping hero video that cannot be paused: no controls, no taps, and it restarts itself whenever the browser stops it. */
function AlwaysOnVideo({ src, poster, lazy = false }: { src: string; poster: string; lazy?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    const play = () => { if (v.paused) void v.play().catch(() => undefined); };
    play();
    const onVisible = () => { if (!document.hidden) play(); };
    const events = ["pause", "suspend", "stalled", "loadeddata", "canplay"] as const;
    events.forEach((e) => v.addEventListener(e, play));
    document.addEventListener("visibilitychange", onVisible);
    const gestures = ["touchstart", "pointerdown", "scroll", "keydown"] as const;
    gestures.forEach((e) => window.addEventListener(e, play, { passive: true, capture: true }));
    const timer = window.setInterval(play, 1500);
    return () => {
      events.forEach((e) => v.removeEventListener(e, play));
      document.removeEventListener("visibilitychange", onVisible);
      gestures.forEach((e) => window.removeEventListener(e, play, { capture: true }));
      window.clearInterval(timer);
    };
  }, [src]);
  return (
    <video ref={ref} autoPlay muted loop playsInline preload={lazy ? "none" : "auto"} poster={poster} src={src} controls={false}
      disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback" tabIndex={-1} aria-hidden="true"
      onContextMenu={(e) => e.preventDefault()} className="pv-always-video pointer-events-none h-full w-full select-none object-cover" />
  );
}

/** Light "pill window" hero: the business name opens around a translucent frame over the full-screen sector video. */
function PillHero({ name, video, poster, embedded = false, children }: { name: string; video: string; poster: string; embedded?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start start", "end start"] });
  const grow = useTransform(scrollYProgress, [0, 0.7], [1, 1.18]);
  const left = useTransform(scrollYProgress, [0, 0.7], ["0%", "-12%"]);
  const right = useTransform(scrollYProgress, [0, 0.7], ["0%", "12%"]);
  const words = name.trim().split(/\s+/);
  const [a, b] = words.length > 1
    ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")]
    : [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))];
  return (
    <section ref={ref} className={`pv-pill-hero relative isolate overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <div className="absolute inset-0 -z-10">
        <AlwaysOnVideo src={video} poster={poster} />
      </div>
      <div className="pv-editorial-overlay absolute inset-0 -z-10" />
      <svg aria-hidden="true" className="pv-pill-lines pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-10 ${95 - i * 9} C 30 ${80 - i * 9}, 60 ${105 - i * 11}, 110 ${60 - i * 8}`} fill="none" stroke="currentColor" strokeWidth={0.15 + (i % 3) * 0.08} />)}
      </svg>
      <div className={`mx-auto flex max-w-6xl flex-col items-center justify-center px-5 text-center ${embedded ? "min-h-full pb-12 pt-20" : "min-h-[100svh] pb-16 pt-28 pv-md:pt-24"}`}>
        <h1 className="flex w-full flex-col items-center gap-3 font-display font-extrabold leading-[0.85] tracking-[-0.045em] text-white pv-md:flex-row pv-md:justify-center pv-md:gap-5">
          <motion.span style={{ x: left }} className="block text-balance text-[clamp(2.6rem,11cqw,7.5rem)] pv-md:whitespace-nowrap pv-md:text-[clamp(2.6rem,6.2cqw,6rem)]"><span className="pv-pill-word block">{a}</span></motion.span>
          <motion.span aria-hidden="true" style={{ scale: grow }} className="pv-pill-window relative block aspect-[1.85/1] w-full max-w-[34rem] shrink-0 overflow-hidden rounded-full border border-white/60 bg-white/10 backdrop-blur-sm pv-md:w-[clamp(11rem,22cqw,20rem)]" />
          {b && <motion.span style={{ x: right }} className="block text-balance text-[clamp(2.6rem,11cqw,7.5rem)] pv-md:whitespace-nowrap pv-md:text-[clamp(2.6rem,6.2cqw,6rem)]"><span className="pv-pill-word block">{b}</span></motion.span>}
        </h1>
        <div className="pv-pill-copy mt-8 flex w-full flex-col items-center [&>*]:mx-auto">{children}</div>
      </div>
    </section>
  );
}

function EditorialHero({ name, label, video, poster, embedded = false, children }: {
  name: string; label: string; video: string; poster: string;
  embedded?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  return (
    <section ref={ref} className={`pv-editorial-hero relative isolate flex overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <motion.div style={{ scale }} className="absolute inset-0 -z-10 will-change-transform">
        <AlwaysOnVideo src={video} poster={poster} />
      </motion.div>
      <div className="pv-editorial-overlay absolute inset-0 -z-10" />
      <div className={`mx-auto flex w-full max-w-7xl flex-col justify-end px-6 ${embedded ? "pb-12 pt-28" : "pb-28 pt-36 pv-md:px-10 pv-md:pb-24"}`}>
        <p className="pv-drop mb-4 text-xs font-medium uppercase tracking-[0.24em] text-white/80">{label}</p>
        <h1 className="pv-drop max-w-5xl text-balance font-display text-[clamp(3.2rem,12cqw,8rem)] font-medium leading-[0.9] tracking-[-0.055em] text-white">{name}</h1>
        <div className="pv-editorial-copy mt-6 max-w-2xl">{children}</div>
        {!embedded && <button onClick={() => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" })} className="mt-10 flex w-fit items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/80 transition hover:text-white" aria-label="Scorri ai contenuti">Scopri di più <ChevronDown className="h-4 w-4" /></button>}
      </div>
    </section>
  );
}

/** Split hero: large business typography and a glass location card sit over the full-screen sector video. */
function SplitHero({ name, label, video, poster, embedded = false, children }: { name: string; label: string; video: string; poster: string; embedded?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start start", "end start"] });
  const lift = useTransform(scrollYProgress, [0, 1], ["0%", "-10%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  return (
    <section ref={ref} className={`pv-split-hero relative isolate overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <div className="absolute inset-0 -z-10">
        <AlwaysOnVideo src={video} poster={poster} />
      </div>
      <div className="pv-editorial-overlay absolute inset-0 -z-10" />
      <div className={`mx-auto grid max-w-6xl items-center gap-10 px-5 pv-md:grid-cols-[1.05fr_1fr] pv-md:gap-14 ${embedded ? "min-h-full pb-12 pt-20" : "min-h-[100svh] pb-16 pt-24 pv-md:pt-20"}`}>
        <div className="min-w-0">
          <h1 className="pv-drop font-display text-[clamp(2.6rem,9cqw,6.2rem)] font-extrabold leading-[0.9] tracking-[-0.04em] text-balance text-white">{name}</h1>
          <div className="mt-6">{children}</div>
        </div>
        <motion.div style={{ y: lift }} className="relative mx-auto w-full max-w-md">
          <motion.div style={{ scale }} className="relative flex aspect-[4/5] items-end overflow-hidden rounded-[2.25rem] border border-white/30 bg-white/10 p-6 shadow-card backdrop-blur-sm">
            <span className="flex items-center gap-2 rounded-full border border-white/30 bg-black/20 px-4 py-3 text-sm font-medium text-white backdrop-blur-md"><MapPin className="h-4 w-4" />{label}</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/** Full-screen looping muted background; on scroll it zooms 1→1.2 and fades while the next content slides over it. */
function VideoHero({ video, poster, embedded = false, children }: { video: string; poster: string; embedded?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Scroll effects always run: the owner wants them even when the phone asks for reduced motion.
  const staticMotion = false;
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, staticMotion ? 1 : 1.2]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, staticMotion ? 1 : 0]);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", staticMotion ? "0%" : "22%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", staticMotion ? "0%" : "-35%"]);
  return (
    <section ref={ref} className={`relative isolate overflow-hidden text-preview-hero ${embedded ? "h-full min-h-full" : "h-[100svh] min-h-[100svh]"}`}>
      <motion.div style={{ scale, opacity, y }} className="absolute inset-0 -z-10 will-change-transform">
        <AlwaysOnVideo src={video} poster={poster} />
      </motion.div>
      <div className="pv-media-overlay absolute inset-0 -z-10" />
      <motion.div style={{ y: textY, opacity }} className={`mx-auto flex h-full max-w-6xl flex-col justify-end px-5 will-change-transform ${embedded ? "pb-10 pt-20" : "pb-24 pt-24 pv-md:pb-20 pv-md:pt-28"}`}>{children}</motion.div>
    </section>
  );
}

/** Swipeable 3D coverflow carousel (embla): side slides tilt back, the centred one comes forward. */
function StudioCarousel({ slides }: { slides: { src: string; title: string }[] }) {
  const [ref, api] = useEmblaCarousel({ loop: true, align: "center" });
  const [sel, setSel] = useState(0);
  useEffect(() => {
    if (!api) return;
    const on = () => setSel(api.selectedScrollSnap());
    on(); api.on("select", on);
    return () => { api.off("select", on); };
  }, [api]);
  return (
    <div className="pv-carousel-stage relative mx-auto mt-12 max-w-5xl" style={{ perspective: "1200px" }}>
      <div ref={ref} className="overflow-hidden">
        <div className="flex touch-pan-y">
          {slides.map((s, i) => {
            const d = ((i - sel + slides.length + slides.length / 2) % slides.length) - slides.length / 2;
            return (
              <div key={i} className="min-w-0 shrink-0 grow-0 basis-[82%] px-2 pv-md:basis-[56%]">
                <div className="pv-carousel-slide relative overflow-hidden rounded-2xl shadow-card transition-[transform,opacity] duration-500 ease-out" style={{ transform: d === 0 ? "none" : `rotateY(${d < 0 ? 14 : -14}deg) scale(.88)`, opacity: d === 0 ? 1 : 0.55 }}>
                  <img src={s.src} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full object-cover" />
                  <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-preview-shade/80 to-transparent p-5 font-display text-lg font-semibold text-preview-hero">{s.title}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button aria-label="Precedente" onClick={() => api?.scrollPrev()} className="grid h-11 w-11 place-items-center rounded-full border bg-card text-card-foreground transition hover:border-primary hover:text-primary"><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex items-center gap-1">{slides.map((_, i) => <button key={i} aria-label={`Vai alla foto ${i + 1}`} onClick={() => api?.scrollTo(i)} className="grid h-8 w-8 place-items-center"><span className={`block h-1.5 rounded-full bg-primary transition-all duration-300 ${i === sel ? "w-8" : "w-3 opacity-30"}`} /></button>)}</div>
        <button aria-label="Successiva" onClick={() => api?.scrollNext()} className="grid h-11 w-11 place-items-center rounded-full border bg-card text-card-foreground transition hover:border-primary hover:text-primary"><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
}

const IMAGES: Record<PreviewTheme, string[]> = { food: [food, food2, food3], beauty: [beauty, beauty2], health: [health, health2], craft: [craft, craft2, craft3] };

type Item = { name: string; desc: string; price: string };
export const EXTRA: Record<PreviewTheme, {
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

export const STORY: Record<PreviewTheme, [string, string][]> = {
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
      { name: "robots", content: "noindex, nofollow, noarchive" },
      { title: "Anteprima sito — LeadHunter" },
      { name: "description", content: "Bozza del nuovo sito web per la tua attività." },
      { property: "og:title", content: "Ecco la bozza del tuo nuovo sito" },
      { property: "og:description", content: "Un'anteprima creata apposta per la tua attività." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivatePreview,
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
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return;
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
        <span key={wi} className="pv-letter-word inline-block whitespace-nowrap">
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
  return <p className="pv-eyebrow text-sm font-semibold uppercase tracking-[0.2em] text-primary">{children}</p>;
}

const DAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];


/** Statement whose words light up one by one as it scrolls through the viewport (motion values only, no React state). */
function ScrollWord({ w, i, n, p }: { w: string; i: number; n: number; p: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const o = useTransform(p, [i / n, (i + 1) / n], [0.15, 1]);
  return <motion.span style={{ opacity: o }} className="mr-[0.25em] inline-block">{w}</motion.span>;
}
function ScrollStatement({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start 0.85", "end 0.4"] });
  const words = text.split(" ");
  return <div ref={ref} className="pv-scroll-statement"><p className="font-display text-3xl font-bold leading-tight tracking-tight pv-md:text-6xl">{words.map((w, i) => <ScrollWord key={i} w={w} i={i} n={words.length} p={scrollYProgress} />)}</p></div>;
}

type ServiceItem = { title: string; text: string; src: string };
const FLOAT_ICONS: Record<PreviewTheme, LucideIcon[]> = {
  craft: [Wrench, Hammer, Cog, Ruler, Drill, Settings],
  food: [UtensilsCrossed, Pizza, ChefHat, Wine, Coffee, Soup],
  beauty: [Scissors, Flower2, Brush, Droplet, Sparkles, Heart],
  health: [Stethoscope, HeartPulse, Pill, Activity, Syringe, ShieldPlus],
};
const FLOAT_SPOTS = [[6, 12, 1.2, 1], [78, 8, 0.7, -1], [40, 30, 1.5, 1], [88, 48, 1, -1], [14, 62, 0.8, 1], [62, 72, 1.3, -1], [30, 88, 0.9, 1], [84, 86, 1.1, -1]] as const;

/** Sector-themed tools/icons that drift and rotate with scroll (transforms only, 60fps). */
function FloatingField({ theme, p, tone = "text-background/15", glow = true }: { theme: PreviewTheme; p: MotionValue<number>; tone?: string; glow?: boolean }) {
  const icons = FLOAT_ICONS[theme];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {glow && <div className="absolute -left-1/4 top-0 h-[70%] w-[70%] rounded-full bg-primary/25 blur-3xl" />}
      {glow && <div className="absolute -right-1/4 bottom-0 h-[70%] w-[70%] rounded-full bg-accent/20 blur-3xl" />}
      {FLOAT_SPOTS.map(([l, t, depth, dir], i) => <FloatIcon key={i} Icon={icons[i % icons.length]!} l={l} t={t} depth={depth} dir={dir} p={p} tone={tone} />)}
    </div>
  );
}
function FloatIcon({ Icon, l, t, depth, dir, p, tone }: { Icon: LucideIcon; l: number; t: number; depth: number; dir: number; p: MotionValue<number>; tone: string }) {
  const reduce = false; // scroll-driven: always on (owner's choice)
  const y = useTransform(p, [0, 1], [0, reduce ? 0 : -260 * depth]);
  const x = useTransform(p, [0, 1], [0, reduce ? 0 : 90 * dir * depth]);
  const rotate = useTransform(p, [0, 1], [0, reduce ? 0 : 220 * dir]);
  return <motion.div style={{ left: `${l}%`, top: `${t}%`, x, y, rotate }} className={`absolute will-change-transform ${tone}`}><Icon style={{ width: `${3 * depth}rem`, height: `${3 * depth}rem` }} strokeWidth={1.25} /></motion.div>;
}

/** Pinned section: vertical scroll drives two photo tracks in opposite directions; the pin length is measured so no empty screen remains. */
function HorizontalServices({ items, extra, title, theme, embedded = false }: { items: ServiceItem[]; extra: ServiceItem[]; title: string; theme: PreviewTheme; embedded?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const trackA = useRef<HTMLDivElement>(null);
  const trackB = useRef<HTMLDivElement>(null);
  const container = useContext(PreviewScrollContainer);
  // Cards always follow the page scroll, even with reduced motion on the phone (owner's choice).
  const reduce = false;
  const [dist, setDist] = useState({ a: 0, b: 0 });
  const [viewportHeight, setViewportHeight] = useState(0);
  useIsoLayoutEffect(() => {
    const measure = () => {
      const viewportWidth = ref.current?.clientWidth ?? window.innerWidth;
      setViewportHeight(container?.current?.clientHeight ?? window.innerHeight);
      setDist({ a: Math.max(0, (trackA.current?.scrollWidth ?? 0) - viewportWidth), b: Math.max(0, (trackB.current?.scrollWidth ?? 0) - viewportWidth) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    if (trackA.current) ro.observe(trackA.current);
    if (trackB.current) ro.observe(trackB.current);
    if (container?.current) ro.observe(container.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [items.length, extra.length, container]);
  const { scrollYProgress } = usePreviewScroll({ target: ref, offset: ["start start", "end end"] });
  const xa = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -dist.a]);
  const xb = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : -dist.b, 0]);
  const pin = Math.max(dist.a, dist.b);
  return (
    <section ref={ref} aria-label="Servizi in dettaglio" className={`pv-service-scroll relative bg-muted text-foreground ${reduce ? "pv-service-native" : ""} ${embedded ? "pv-service-embedded" : ""}`} style={{ height: reduce ? "auto" : viewportHeight + pin, "--pv-scroll-height": `${viewportHeight}px` } as CSSProperties}>
      <div className="pv-service-pin sticky top-0 flex h-[100svh] flex-col justify-center gap-4 overflow-hidden" style={{ height: "var(--pv-scroll-height, 100svh)" }}>
        <FloatingField theme={theme} p={scrollYProgress} tone="text-muted-foreground/15" glow={false} />
        <p className="relative px-5 text-xs font-semibold uppercase tracking-[0.25em] opacity-60 pv-md:px-12">{title}</p>
        <motion.div ref={trackA} style={{ x: xa }} className="pv-service-track relative flex w-max gap-5 px-5 will-change-transform pv-md:px-12" tabIndex={0} role="region" aria-label="Foto dei servizi">
          {items.map((it, i) => <ServiceCard key={it.title} it={it} n={i + 1} />)}
        </motion.div>
        <motion.div ref={trackB} style={{ x: xb }} className="pv-service-track relative flex w-max gap-5 px-5 will-change-transform pv-md:px-12" tabIndex={0} role="region" aria-label="Punti di forza">
          {extra.map((it, i) => <ServiceCard key={i} it={it} small />)}
        </motion.div>
      </div>
    </section>
  );
}
function ServiceCard({ it, n, small }: { it: ServiceItem; n?: number; small?: boolean }) {
  return (
    <article className={`group relative shrink-0 overflow-hidden rounded-[2rem] ${small ? "h-[24svh] w-[60cqw] pv-md:w-[30cqw]" : "h-[38svh] w-[78cqw] pv-md:w-[42cqw]"}`}>
      <img src={it.src} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition duration-1000 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-preview-shade via-preview-shade/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-preview-hero pv-md:p-8">
        {n && <span className="font-display text-5xl font-bold opacity-30 pv-md:text-7xl">0{n}</span>}
        <h3 className={`font-display font-bold ${small ? "text-lg pv-md:text-2xl" : "text-2xl pv-md:text-4xl"}`}>{it.title}</h3>
        {!small && <p className="mt-2 max-w-lg text-sm opacity-85">{it.text}</p>}
      </div>
    </article>
  );
}

/** Masonry photo wall with a full-screen lightbox. */
function Mosaic({ photos, name }: { photos: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const tiles = Array.from({ length: 6 }, (_, i) => photos[i % photos.length]!);
  const spans = ["pv-md:col-span-2 pv-md:row-span-2", "", "", "pv-md:row-span-2", "", "pv-md:col-span-2"];
  return (
    <>
      <div className="grid auto-rows-[9rem] grid-cols-2 gap-3 pv-md:auto-rows-[12rem] pv-md:grid-cols-4">
        {tiles.map((src, i) => (
          <Reveal key={i} from="zoom" delay={i * 80} className={spans[i] ?? ""}>
            <button onClick={() => setOpen(i)} aria-label={`Apri foto ${i + 1}`} className="group relative h-full w-full overflow-hidden rounded-2xl">
              <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
              <span className="absolute inset-0 bg-primary/0 transition group-hover:bg-primary/20" />
            </button>
          </Reveal>
        ))}
      </div>
      {open !== null && (
        <div role="dialog" aria-label={`Foto di ${name}`} onClick={() => setOpen(null)} className="pv-page-in fixed inset-0 z-[70] grid place-items-center bg-preview-shade/90 p-4">
          <img src={tiles[open]} alt="" referrerPolicy="no-referrer" className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-glow" />
          <div className="absolute inset-x-0 bottom-6 flex justify-center gap-3" onClick={(e) => e.stopPropagation()}>
            <Button size="icon" variant="secondary" aria-label="Foto precedente" onClick={() => setOpen((open + tiles.length - 1) % tiles.length)}><ChevronLeft /></Button>
            <Button size="icon" variant="secondary" aria-label="Chiudi foto" onClick={() => setOpen(null)}><X /></Button>
            <Button size="icon" variant="secondary" aria-label="Foto successiva" onClick={() => setOpen((open + 1) % tiles.length)}><ChevronRight /></Button>
          </div>
        </div>
      )}
    </>
  );
}

const SERVICE_TEXT: Record<PreviewTheme, string[]> = {
  food: ["Ingredienti scelti ogni mattina e ricette preparate al momento.", "Porzioni generose, sapori veri, niente scorciatoie.", "Perfetto per una cena tra amici o un pranzo veloce.", "Chiedi consiglio: ti diciamo cosa provare oggi."],
  beauty: ["Consulenza iniziale per capire cosa ti serve davvero.", "Prodotti professionali e tecniche aggiornate.", "Un ambiente rilassante, senza fretta.", "Consigli pratici per mantenere il risultato a casa."],
  health: ["Ascolto, valutazione e un percorso spiegato con chiarezza.", "Strumenti aggiornati e protocolli seri.", "Appuntamenti puntuali e attese ridotte.", "Ti seguiamo anche dopo, passo dopo passo."],
  craft: ["Diagnosi accurata e preventivo chiaro prima di iniziare.", "Attrezzatura professionale e ricambi di qualità.", "Tempi certi: ti aggiorniamo a ogni passaggio.", "Lavoro pulito, garantito e controllato."],
};

function PrivatePreview() {
  const { d, pg } = Route.useSearch();
  const { user, ready } = useSearchAuth();
  if (!ready) return null;
  if (!user) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-10 text-center text-muted-foreground">
      <p>Questo è un vecchio link privato: per vederlo accedi al tuo account. I clienti devono usare il link breve /p/… ricevuto.</p>
      <a href={`/?accesso&next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/anteprima")}`} className="rounded-md bg-primary px-5 py-2 font-medium text-primary-foreground">Accedi e apri l'anteprima</a>
    </div>
  );
  return <PreviewPage encoded={d} pg={pg} />;
}

/** Keeps long third-party descriptions from turning into a wall of text on a phone. */
function shortSummary(text: string | undefined, max = 140): string | undefined {
  const clean = text?.replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf("? "));
  if (sentence >= max * 0.55) return head.slice(0, sentence + 1);
  return `${head.replace(/\s+\S*$/, "").replace(/[,;:\s]+$/, "")}…`;
}

export function PreviewPage({ encoded: d, pg, publicId, embedded = false }: { encoded: string; pg?: "storia" | "menu" | undefined; publicId?: string | undefined; embedded?: boolean | undefined }) {
  const navigate = useNavigate();
  const scrollContainer = useRef<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [rootWidth, setRootWidth] = useState(0);
  const [curtain, setCurtain] = useState(false);
  const [embeddedPage, setEmbeddedPage] = useState<"home" | "storia" | "menu">("home");
  const page = embedded ? embeddedPage : pg ?? "home";
  const go = (to: "home" | "storia" | "menu", hash?: string) => {
    if (to === page && !hash) return;
    setCurtain(true);
    setTimeout(() => {
      if (embedded) {
        setEmbeddedPage(to);
        if (hash) document.getElementById(hash)?.scrollIntoView();
        else document.querySelector(".studio-preview")?.parentElement?.scrollTo({ top: 0 });
        setTimeout(() => setCurtain(false), 80);
        return;
      }
      const nextPage = to === "home" ? undefined : to;
      const navigation = publicId
        ? navigate({ to: "/p/$id", params: { id: publicId }, search: { pg: nextPage } })
        : navigate({ to: "/anteprima", search: { d, pg: nextPage } });
      navigation.then(() => {
        if (hash) document.getElementById(hash)?.scrollIntoView(); else window.scrollTo(0, 0);
        setTimeout(() => setCurtain(false), 80);
      });
    }, 550);
  };
  const data = decodePreview(d);
  const [tab, setTab] = useState(0);
  const [faq, setFaq] = useState<number | null>(0);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollYProgress: pageProgress } = useScroll(embedded ? { container: scrollContainer } : {});
  const [today, setToday] = useState<string | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useState<{ me: boolean; t: string }[]>([]);
  const [ask, setAsk] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [req, setReq] = useState({ name: "", when: "", msg: "" });
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setRootWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const source = embedded ? scrollContainer.current : window;
    const on = () => setScrolled((embedded ? scrollContainer.current?.scrollTop ?? 0 : window.scrollY) > 40);
    source?.addEventListener("scroll", on, { passive: true });
    on();
    setToday(DAYS[new Date().getDay()] ?? null);
    return () => source?.removeEventListener("scroll", on);
  }, [embedded]);
  const photos = data?.ph?.length ? data.ph : null;

  if (!data) return <p className="p-10 text-center text-muted-foreground">Anteprima non valida.</p>;
  const theme = themeFor(data.c);
  const design = previewDesign(data);
  const ai = data.ai;
  const sector = sectorFor(data.c);
  const sectorCopy = { tagline: sector.tagline, services: sector.services, cta: sector.cta };
  const baseCopy = ai ? { ...sectorCopy, tagline: ai.tagline, services: ai.services } : sectorCopy;
  const copy = { ...baseCopy, cta: data.custom?.cta?.trim() || baseCopy.cta };
  const extra = ai ? { story: ai.story, menuTitle: ai.menuTitle, menu: Object.fromEntries(ai.menu.map((s) => [s.title, s.items])), faq: ai.faq.map((f) => [f.q, f.a] as [string, string]) } : EXTRA[theme];
  const story: [string, string][] = ai ? ai.timeline.map((s) => [s.title, s.text]) : STORY[theme];
  const nameHash = Array.from(data.n).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const stockPhotos = data.sx?.photos?.length ? data.sx.photos.map((p) => p.src) : null;
  const gallery = photos ?? stockPhotos ?? (nameHash % 2 ? [...IMAGES[theme]].reverse() : IMAGES[theme]);
  const heroVideo = data.sx?.video?.src ?? VIDEOS[theme];
  const heroPoster = data.sx?.video?.poster || gallery[0]!;
  const proof = socialProof(data);
  const cal = calUrl(data.custom?.calLink ?? ENGINE.calLink);
  const bot = typebotUrl(data.custom?.typebotId ?? ENGINE.typebotId);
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
  const summary = shortSummary(data.s);
  const heroText = ai?.headline ? <><span className="block text-balance font-display text-2xl font-semibold tracking-tight pv-md:text-3xl">{ai.headline}</span><span className="mt-2 block">{ai.subheadline ?? summary ?? ai.tagline}</span></> : summary ?? (ai ? ai.tagline : localTaglines[theme]);
  const tel = data.p?.replace(/\s/g, "");
  const waPhone = data.custom?.whatsapp !== undefined ? data.custom.whatsapp.replace(/\s/g, "") : tel;
  const wa = waPhone ? `https://wa.me/${waPhone.replace(/^\+/, "").replace(/^(?!39)/, "39")}` : undefined;
  const directions = `https://www.openstreetmap.org/?mlat=${data.lat}&mlon=${data.lng}#map=16/${data.lat}/${data.lng}`;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${data.lng-0.01},${data.lat-0.006},${data.lng+0.01},${data.lat+0.006}&layer=mapnik&marker=${data.lat},${data.lng}`;
  const todayLine = today ? data.h?.find((l) => l.toLowerCase().startsWith(today)) : undefined;
  const live = now ? openStatus(data.h, now) : null;
  const perks = strengths(data);
  const reqText = `Ciao ${data.n}, sono ${req.name || "…"}.${req.when ? ` Vorrei ${theme === "food" ? "prenotare per" : "un appuntamento il"} ${req.when}.` : ""} ${req.msg}`.trim();
  const badgeTone = "bg-card/90 text-card-foreground shadow-card";
  const jump = (hash?: string) => {
    setMenuOpen(false);
    if (page !== "home") return go("home", hash);
    if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
    else if (embedded) scrollContainer.current?.scrollTo({ top: 0, behavior: "smooth" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const plan = planFor(sector);
  const order = sectionsFor(sector);
  const fill = (t: string) => t.replaceAll("{n}", data.n).replaceAll("{town}", town);
  const ttl = (k: SectionId, i: 0 | 1, fallback: string) => fill(plan?.titles?.[k]?.[i] || fallback);
  const galleryId = order.includes("carousel") ? "carousel" : "mosaic";
  const sectionNav: Partial<Record<SectionId, [string, string]>> = { story: [ttl("story", 0, "Chi siamo"), "storia"], [galleryId]: [ttl(galleryId, 0, sector.place), "studio"], services: ["Servizi", "servizi"] };
  const sectionLinks: [string, () => void][] = [];
  for (const k of order) {
    const hit = typeof k === "string" ? sectionNav[k] : k.nav ? ([k.nav, k.id] as [string, string]) : undefined;
    if (hit) sectionLinks.push([hit[0], () => jump(hit[1])]);
  }
  const faqs = !ai && plan?.faq ? plan.faq : extra.faq;
  const links: [string, () => void][] = [["Home", () => jump()], ...sectionLinks, [extra.menuTitle, () => { setMenuOpen(false); go("menu"); }], ["La nostra storia", () => { setMenuOpen(false); go("storia"); }], ["Contattaci", () => jump("contatti")]];
  const slides = Array.from({ length: Math.max(4, gallery.length) }, (_, i) => ({ src: gallery[i % gallery.length]!, title: copy.services[i % copy.services.length] ?? data.n }));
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
      <Button asChild size="lg" variant="secondary" className="hidden pv-md:inline-flex"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
    </div>
  );

  const flow = sector.flow;
  const info = (b: InfoBlock) => (
    <section id={b.id} aria-label={b.eyebrow} className={`scroll-mt-16 px-5 py-14 pv-md:py-24 ${b.look === "cards" ? "bg-muted/40" : ""}`}>
      <div className={`mx-auto max-w-6xl ${b.look === "rows" ? "grid gap-10 pv-md:grid-cols-[0.8fr_1.2fr] pv-md:gap-16" : ""}`}>
        <Reveal className={b.look === "rows" ? "pv-md:sticky pv-md:top-24 pv-md:self-start" : "max-w-2xl"}>
          <Eyebrow>{b.eyebrow}</Eyebrow>
          <h2 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{fill(b.title)}</h2>
          {b.text && <p className="mt-4 text-muted-foreground">{fill(b.text)}</p>}
          {b.action === "book" && <Button className="mt-6" onClick={book}><CalendarDays />{copy.cta}</Button>}
          {b.action === "call" && (tel ? <Button asChild className="mt-6"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button> : <Button className="mt-6" onClick={book}><CalendarDays />{copy.cta}</Button>)}
          {b.action === "social" && data.ig && <Button asChild variant="secondary" className="mt-6"><a href={data.ig} target="_blank" rel="noreferrer"><Instagram />Seguici su Instagram</a></Button>}
        </Reveal>
        <div className="min-w-0">
          {b.look === "rows" && (
            <ul className="divide-y border-y">
              {b.items.map(([t, d], i) => <li key={t} className="py-6"><Reveal delay={i * 80}><h3 className="font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{fill(t)}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fill(d)}</p></Reveal></li>)}
            </ul>
          )}
          {b.look === "cards" && (
            <ul className={`mt-10 grid gap-3 pv-sm:grid-cols-2 ${b.items.length === 4 ? "pv-lg:grid-cols-4" : "pv-lg:grid-cols-3"}`}>
              {b.items.map(([t, d], i) => <li key={t} className="rounded-[var(--radius)] border bg-card p-5 pv-md:p-6"><Reveal delay={i * 80}><Check className="h-5 w-5 text-primary" /><h3 className="mt-4 font-display text-lg font-semibold tracking-tight">{fill(t)}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fill(d)}</p></Reveal></li>)}
            </ul>
          )}
          {b.look === "steps" && (
            <ol className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius)] border bg-border pv-md:grid-cols-3">
              {b.items.map(([t, d], i) => <li key={t} className="bg-card p-5 pv-md:p-7"><Reveal delay={i * 120}><span className="pv-price font-display text-sm font-semibold text-primary">0{i + 1}</span><h3 className="mt-3 font-display text-xl font-semibold tracking-tight">{fill(t)}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fill(d)}</p></Reveal></li>)}
            </ol>
          )}
          {b.look === "chips" && (
            <ul className="mt-8 flex flex-wrap gap-2">
              {b.items.map(([t, d]) => <li key={t} className="rounded-2xl border bg-card px-4 py-2.5 text-sm"><span className="font-semibold">{fill(t)}</span><span className="text-muted-foreground"> · {fill(d)}</span></li>)}
            </ul>
          )}
          {b.draft && <p className="mt-6 text-xs text-muted-foreground">Esempio: le voci definitive le inseriamo insieme.</p>}
        </div>
      </div>
    </section>
  );
  const serviceText = (i: number) => (!ai && sector.details[i]) || SERVICE_TEXT[theme][i % 4]!;
  const blocks: Record<SectionId, ReactNode> = {
    statement: (<>
      <section aria-label="In breve" className="mx-auto max-w-5xl px-5 py-14 pv-md:py-32">
        <Eyebrow>{data.c} a {town}</Eyebrow>
        <div className="mt-6"><ScrollStatement text={`${data.n} è il posto dove ${sector.statement}. Qui a ${town}, ogni giorno.`} /></div>
      </section>
    </>),
    story: (<>
      <section id="storia" className="scroll-mt-16 mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 pv-md:grid-cols-[1.1fr_1fr] pv-md:gap-16 pv-md:py-28">
        <Reveal from="up">
          <Eyebrow>{ttl("story", 0, "Chi siamo")}</Eyebrow>
          <h2 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{data.n}, {data.c.toLowerCase()} a {town}.</h2>
          <p className="mt-5 max-w-prose text-base leading-relaxed text-muted-foreground pv-md:text-lg">{summary ? `${summary} ${extra.story}` : extra.story}</p>
          <dl className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius)] border bg-border text-sm pv-sm:grid-cols-2">
            <div className="bg-card p-4"><dt className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Dove</dt><dd className="mt-1 font-medium">{data.a}</dd></div>
            <div className="bg-card p-4"><dt className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Oggi</dt><dd className="mt-1 font-medium">{todayLine ?? "Orari su richiesta"}</dd></div>
          </dl>
        </Reveal>
        <Reveal from="up" delay={120}>
          <figure className="overflow-hidden rounded-[calc(var(--radius)*1.5)] border bg-card p-2 shadow-card">
            <img src={gallery[1] ?? gallery[0]} alt={`${data.n} a ${town}`} loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full rounded-[var(--radius)] object-cover pv-md:aspect-[4/5]" />
          </figure>
        </Reveal>
      </section>
    </>),
    carousel: (<>
      {gallery.length > 1 && (
        <section id="studio" className="scroll-mt-16 overflow-hidden bg-muted py-14 pv-md:py-24 text-foreground">
          <Reveal className="px-5 text-center"><Eyebrow>{ttl("carousel", 0, sector.place)}</Eyebrow><h2 className="mt-2 text-3xl font-bold pv-md:text-5xl">{ttl("carousel", 1, "Guarda dove ti aspettiamo")}</h2><p className="mt-2 text-sm opacity-70">Scorri le foto: trascina o usa le frecce.</p></Reveal>
          <StudioCarousel slides={slides} />
          {plan && data.ig && <p className="mt-6 text-center"><Button asChild variant="secondary"><a href={data.ig} target="_blank" rel="noreferrer"><Instagram />Altre foto su Instagram</a></Button></p>}
          {photos && <p className="mt-6 text-center text-xs text-muted-foreground">Foto salvate dell’attività</p>}
        </section>
      )}
    </>),
    pitch: (<>
      {/* LOST REVENUE PITCH */}
      <section aria-label="Clienti persi senza sito" className="relative bg-muted/60 px-3 py-16 pv-md:px-6 pv-md:py-20">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-destructive/25 bg-card text-foreground shadow-glow">
          <div className="grid gap-0 pv-md:grid-cols-[1.2fr_1fr]">
            <div className="p-6 pv-md:p-8">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-destructive"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" /></span>Senza un sito web, in questo momento</p>
              <h2 className="mt-3 text-2xl font-bold leading-tight pv-md:text-4xl">Ogni mese circa <span className="text-destructive">~{loss.lostCustomers} {loss.unit}</span> scelgono un concorrente al posto di {data.n}.</h2>
              <p className="mt-3 text-sm opacity-80 pv-md:text-base">A {town} si fanno circa <b>{loss.searches.toLocaleString("it-IT")}</b> ricerche Google al mese per «{data.c.toLowerCase()}». Chi cerca guarda i risultati vicini, prova i siti che trova e prenota lì: chi non ha un sito semplicemente non viene scelto.</p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border">
              {[["Ricerche al mese a " + town, loss.searches.toLocaleString("it-IT")], ["Ricerche nella tua zona", `~${loss.reach.toLocaleString("it-IT")}`], [`${loss.unit[0]?.toUpperCase()}${loss.unit.slice(1)} persi al mese`, `~${loss.lostCustomers}`], ["Fatturato perso all'anno", `€${loss.yearly.toLocaleString("it-IT")}`]].map(([k, v], i) => (
                <div key={k} className={`p-5 ${i === 3 ? "bg-destructive/10" : "bg-card"}`}><p className={`font-display text-2xl font-bold pv-md:text-3xl ${i === 3 ? "text-destructive" : ""}`}>{v}</p><p className="mt-1 text-xs opacity-75">{k}</p></div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-border px-6 py-4 pv-sm:flex-row pv-sm:items-center pv-sm:justify-between pv-md:px-8">
            <p className="text-xs opacity-60">Stima indicativa: domanda media di settore per abitante a {town}, ~{Math.min(loss.competitors, 20)} concorrenti vicini, 40% delle ricerche va a chi ha un sito, spesa media €{loss.ticket}. Non sono dati reali dell'attività.</p>
            <Button size="sm" className="shrink-0 bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => document.getElementById("contatti")?.scrollIntoView({ behavior: "smooth" })}>Voglio recuperarli →</Button>
          </div>
        </div>
      </section>
      {/* END LOST REVENUE PITCH */}
    </>),
    services: (<>
      <section id="servizi" className="scroll-mt-16 px-5 py-16 pv-md:py-28">
        <div className={`mx-auto grid max-w-6xl gap-10 ${flow === "showcase" ? "" : "pv-md:grid-cols-[0.8fr_1.2fr] pv-md:gap-16"}`}>
          <Reveal className={flow === "showcase" ? "max-w-2xl" : "pv-md:sticky pv-md:top-24 pv-md:self-start"}><Eyebrow>Servizi</Eyebrow><h2 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{sector.head}</h2><p className="mt-4 text-muted-foreground">Scegli quello che ti serve e scrivici: ti rispondiamo noi, direttamente.</p></Reveal>
          <ol className={flow === "showcase" ? "grid gap-4 pv-sm:grid-cols-2 pv-lg:grid-cols-3" : flow === "trust" ? "grid gap-3 pv-sm:grid-cols-2" : "divide-y border-y"}>
            {copy.services.map((s, i) => (
              <li key={s} className={flow === "showcase" ? "overflow-hidden rounded-[var(--radius)] border bg-card" : flow === "trust" ? "rounded-[var(--radius)] border bg-card p-5 pv-md:p-6" : "py-6 pv-md:py-8"}>
                {flow === "showcase" && <img src={gallery[(i + 1) % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full object-cover" />}
                <Reveal delay={i * 80} from="up" className={flow === "showcase" ? "p-5 pv-md:p-6" : ""}>
                  <div className={flow === "menu" ? "grid grid-cols-[auto_minmax(0,1fr)] gap-x-5" : ""}>
                    <span className="pv-price font-display text-sm font-semibold text-primary">{String(i + 1).padStart(2, "0")}</span>
                    <div className={flow === "menu" ? "min-w-0" : "mt-4"}>
                      <h3 className="font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{s}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{serviceText(i)}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>),
    horizontal: (<>
      <HorizontalServices embedded={embedded} theme={theme} title={`I servizi di ${data.n}`} items={copy.services.slice(0, 4).map((t, i) => ({ title: t, text: serviceText(i), src: gallery[(i + 1) % gallery.length]! }))} extra={[...perks, ...perks].slice(0, 6).map((t, i) => ({ title: t.title, text: t.text, src: gallery[(i + 3) % gallery.length]! }))} />
    </>),
    steps: (<>
      {ai?.steps && (
        <section aria-label="Come funziona" className="mx-auto max-w-6xl px-5 pt-12 pv-md:pt-20">
          <Eyebrow>Come funziona</Eyebrow>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius)] border bg-border pv-md:grid-cols-3">
            {ai.steps.map((s, i) => (
              <li key={s.title} className="bg-card p-5 pv-md:p-7">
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
    </>),
    perks: (<>
      <section aria-label="Punti di forza" className="mx-auto max-w-6xl px-5 pt-14 pv-md:pt-24">
        {plan?.titles?.perks && <Reveal className="mb-8 max-w-2xl"><Eyebrow>{ttl("perks", 0, "")}</Eyebrow><h2 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{ttl("perks", 1, "")}</h2></Reveal>}
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius)] border bg-border pv-sm:grid-cols-2 pv-lg:grid-cols-4">
          {perks.map((k, i) => (
            <li key={k.title} className="bg-card p-5 pv-md:p-7">
              <Reveal delay={i * 90} from="up">
                <Check className="h-5 w-5 text-primary" />
                <p className="mt-4 font-display text-base font-semibold tracking-tight pv-md:text-lg">{k.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{k.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>),
    menu: (<>
      <section id="menu" className={`mx-auto px-5 py-14 pv-md:py-24 ${design.id === "editorial" ? "pv-editorial-menu max-w-6xl" : "max-w-4xl"}`}>
        <Reveal className="text-center"><Eyebrow>{extra.menuTitle}</Eyebrow><h2 className="mt-2 text-3xl font-bold pv-md:text-5xl">Scopri {extra.menuTitle.toLowerCase()} di {data.n}</h2><p className="mt-2 text-xs text-muted-foreground">{ai ? "Prezzi indicativi: li confermiamo insieme." : "Esempio: il listino definitivo lo inseriamo insieme."}{plan?.menuNote ? ` ${plan.menuNote}` : ""}</p></Reveal>
        <div className="mt-8 flex justify-center gap-2 overflow-x-auto">
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`pv-menu-tab rounded-full border px-5 py-2 text-sm font-medium transition duration-300 ${tab === i ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/40"}`}>{t}</button>
          ))}
        </div>
        <div key={tab} className="mt-8 border-t">
          {(extra.menu[tabs[tab] ?? ""] ?? []).map((it, i) => (
            design.id === "editorial" ? (
              <article key={it.name} className="pv-editorial-row pv-flip grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 border-b py-5 pv-sm:grid-cols-[8rem_1fr_auto] pv-sm:gap-6" style={{ animationDelay: `${i * 90}ms` }}>
                <img src={gallery[i % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="pv-editorial-row-img aspect-square h-[5.5rem] w-[5.5rem] rounded-sm object-cover pv-sm:h-32 pv-sm:w-32" />
                <div><p className="font-display text-lg font-semibold pv-sm:text-xl">{it.name}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it.desc}</p></div>
                <span className="pv-price font-display text-base font-medium text-primary pv-sm:text-lg">{it.price}</span>
              </article>
            ) : (
              <div key={it.name} className="pv-flip flex items-baseline justify-between gap-4 border-b py-4" style={{ animationDelay: `${i * 90}ms` }}>
                <div><p className="font-semibold">{it.name}</p><p className="text-sm text-muted-foreground">{it.desc}</p></div>
                <span className="pv-price shrink-0 font-display text-lg font-bold text-primary">{it.price}</span>
              </div>
            )
          ))}
        </div>
      </section>
    </>),
    reviews: (<>
      <section id="recensioni" className="bg-muted/50 px-5 py-16 pv-md:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal><Eyebrow>{proof.some((r) => r.r) ? "Recensioni" : "Perché sceglierci"}</Eyebrow><h2 className="mt-3 max-w-2xl text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">Le ragioni per scegliere {data.n}</h2></Reveal>
          <div className="mt-10 grid gap-3 pv-md:grid-cols-3 pv-md:gap-4">
            {proof.map((r, i) => (
              <Reveal key={i} delay={i * 90} from="up" className={i === 0 ? "pv-md:col-span-2" : ""}>
                <figure className="h-full rounded-[var(--radius)] border bg-card p-6 pv-md:p-8">
                  {r.r ? <Stars r={r.r} /> : <Quote className="h-5 w-5 text-primary" />}
                  <blockquote className={`pv-review-quote mt-4 whitespace-pre-line text-muted-foreground ${i === 0 ? "text-base pv-md:text-lg" : "text-sm"} line-clamp-6`}>{r.text}</blockquote>
                  <figcaption className="mt-4 font-display font-semibold">{r.title}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>),
    mosaic: (<>
      <section aria-label="Galleria" id={galleryId === "mosaic" ? "studio" : undefined} className="scroll-mt-16 mx-auto max-w-6xl px-5 py-14 pv-md:py-24">
        <Reveal className="mb-10 text-center"><Eyebrow>{ttl("mosaic", 0, "Galleria")}</Eyebrow><h2 className="mt-2 text-3xl font-bold pv-md:text-5xl">{ttl("mosaic", 1, "Uno sguardo da vicino")}</h2><p className="mt-2 text-sm text-muted-foreground">Tocca una foto per ingrandirla.</p></Reveal>
        <Mosaic photos={gallery} name={data.n} />
      </section>
    </>),
    hours: (<>
      {data.h?.length ? (
        <section className="mx-auto max-w-3xl px-5 py-14 pv-md:py-24">
          <Reveal className="text-center"><Eyebrow>Orari</Eyebrow><h2 className="mt-2 text-3xl font-bold pv-md:text-5xl">Quando trovarci</h2></Reveal>
          <div className="mt-10 border-t">
            {data.h.map((line, i) => {
              const isToday = !!today && line.toLowerCase().startsWith(today);
              const [day, ...rest] = line.split(": ");
              return (
                <Reveal key={line} from={i % 2 ? "right" : "left"} delay={i * 70}>
                  <div className={`flex items-center justify-between gap-4 border-b px-1 py-3.5 ${isToday ? "font-semibold text-primary" : ""}`}>
                    <span className="capitalize">{day}{isToday ? " · oggi" : ""}</span><span className="pv-price text-sm">{rest.join(": ")}</span>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      ) : null}
    </>),
    faq: (<>
      <section className="mx-auto max-w-3xl px-5 py-12 pv-md:py-20">
        <Reveal className="text-center"><Eyebrow>Domande frequenti</Eyebrow><h2 className="mt-2 text-3xl font-bold">Hai qualche dubbio?</h2></Reveal>
        <div className="mt-8 border-t">
          {faqs.map(([q, a], i) => (
            <Reveal key={q} delay={i * 90}>
              <button onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i} className="w-full border-b py-5 text-left">
                <span className="flex items-center justify-between gap-4 font-display text-lg font-semibold tracking-tight">{q}<ChevronDown className={`h-5 w-5 transition-transform duration-500 ${faq === i ? "rotate-180" : ""}`} /></span>
                <span className={`grid transition-all duration-500 ${faq === i ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><span className="overflow-hidden text-sm text-muted-foreground">{a}</span></span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>
    </>),
    contacts: (<>
      <section id="contatti" className="bg-muted/40 px-5 py-14 pv-md:py-24">
        <div className="mx-auto grid max-w-6xl gap-8 pv-md:grid-cols-2">
          <Reveal from="left">
            <Eyebrow>{ttl("contacts", 0, "Contatti")}</Eyebrow>
            <h2 className="mt-2 text-3xl font-bold pv-md:text-5xl">{ttl("contacts", 1, `${sector.callFirst ? "Chiama" : "Vieni da"} {n}`)}</h2>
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
              <form className="mt-8 grid gap-3 rounded-[var(--radius)] border bg-card p-5" onSubmit={(e) => { e.preventDefault(); window.open(`${wa}?text=${encodeURIComponent(reqText)}`, "_blank", "noopener"); }}>
                <p className="font-display text-lg font-semibold">Richiesta rapida</p>
                <input required value={req.name} onChange={(e) => setReq({ ...req, name: e.target.value })} placeholder="Il tuo nome" aria-label="Il tuo nome" className="rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <input value={req.when} onChange={(e) => setReq({ ...req, when: e.target.value })} placeholder={theme === "food" ? "Quando? es. sabato sera, 4 persone" : "Quando ti farebbe comodo?"} aria-label="Quando" className="rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <textarea value={req.msg} onChange={(e) => setReq({ ...req, msg: e.target.value })} rows={2} placeholder="Scrivi la tua richiesta" aria-label="Messaggio" className="resize-none rounded-xl border bg-background/70 px-4 py-2.5 text-sm outline-hidden transition focus:border-primary focus:ring-2 focus:ring-primary/30" />
                <Button type="submit" variant="whatsapp" className="pv-shine"><Send />Invia su WhatsApp</Button>
                {plan?.formHint && <p className="text-xs text-muted-foreground">{plan.formHint}</p>}
              </form>
            )}
          </Reveal>
          <Reveal from="right" delay={150}>
            <div className="overflow-hidden rounded-[var(--radius)] border bg-card p-2">
              <iframe title="Mappa" src={mapSrc} className="h-80 w-full rounded-[calc(var(--radius)*0.75)]" loading="lazy" />
            </div>
          </Reveal>
        </div>
      </section>
    </>),
  };

  // Mobile-first default avoids a desktop flash on phones; layout effect measures before paint.
  const width = rootWidth || 390;
  const responsiveClasses = [
    width >= 640 ? "pv-sm-up" : "",
    width >= 768 ? "pv-md-up" : "",
    width >= 1024 ? "pv-lg-up" : "",
    width < 768 ? "pv-mobile" : "",
  ].filter(Boolean).join(" ");

  return (
    <PreviewScrollContainer.Provider value={embedded ? scrollContainer : undefined}>
    <div ref={(node) => { rootRef.current = node; if (embedded) scrollContainer.current = node?.parentElement ?? null; }} className={`pv-glass-bg pv-design-${design.id} pv-font-${design.font} pv-smooth overflow-x-clip bg-background pb-24 text-foreground pv-md:pb-0 ${responsiveClasses} ${embedded ? "studio-preview relative h-full" : "min-h-screen"}`} style={design.palette as CSSProperties}
>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0"><FloatingField theme={theme} p={pageProgress} tone="text-primary/10" glow={false} /></div>
      <motion.div className="fixed inset-x-0 top-0 z-30 h-1 origin-left bg-gradient-to-r from-primary to-accent" style={{ scaleX: pageProgress }} />
      <header className={`fixed inset-x-0 top-0 z-20 text-foreground transition-all duration-500 ${design.id === "editorial" ? "pv-editorial-header border-b bg-background/95" : scrolled ? "border-b bg-background/85 backdrop-blur" : "bg-gradient-to-b from-background/80 to-transparent"}`}>
        <div className={`mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 transition-all duration-500 ${scrolled ? "py-2" : "py-4"}`}>
          <button onClick={() => jump()} className="min-w-0 text-left font-display text-lg font-semibold">
            <span className="block truncate">{data.n}</span>
            {design.id === "editorial" && <span className="block truncate font-sans text-[0.6rem] font-normal uppercase tracking-[0.2em] text-muted-foreground">{data.c} · {town}</span>}
          </button>
          <div className="flex shrink-0 items-center gap-2">
            {design.id !== "editorial" && <Button size="sm" className="pv-pulse" onClick={book}><CalendarDays />Prenota</Button>}
            {design.id !== "editorial" && tel && <Button asChild size="sm" variant="secondary" className="hidden pv-sm:inline-flex"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
            <button aria-label="Apri menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="pv-nav-icon grid h-10 w-10 place-items-center rounded-full border bg-card/80 text-card-foreground transition hover:border-primary hover:text-primary"><Menu className="h-5 w-5" /></button>
          </div>
        </div>
      </header>

      {/* MENU A TRE LINEE */}
      <div role="dialog" aria-label="Menu" aria-hidden={!menuOpen} className={`fixed inset-0 z-[55] transition-[visibility] duration-500 ${menuOpen ? "visible" : "invisible"}`}>
        <div onClick={() => setMenuOpen(false)} className={`absolute inset-0 bg-preview-shade/50 transition-opacity duration-500 ${menuOpen ? "opacity-100" : "opacity-0"}`} />
        <nav className={`absolute inset-y-0 right-0 flex w-[min(24rem,88cqw)] flex-col bg-background p-6 shadow-glow transition-transform duration-500 ease-[cubic-bezier(.77,0,.18,1)] ${menuOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex items-center justify-between"><span className="truncate font-display text-lg font-bold">{data.n}</span><button aria-label="Chiudi menu" onClick={() => setMenuOpen(false)} className="pv-nav-icon grid h-10 w-10 place-items-center rounded-full border"><X className="h-5 w-5" /></button></div>
          <ul className="mt-8 grid gap-1">
            {links.map(([l, fn], i) => (
              <li key={l} className={`transition-all duration-500 ${menuOpen ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"}`} style={{ transitionDelay: menuOpen ? `${120 + i * 50}ms` : "0ms" }}>
                <button onClick={fn} className="group flex w-full items-center justify-between rounded-xl px-3 py-3 text-left font-display text-2xl font-semibold transition hover:bg-muted hover:text-primary">{l}<ChevronRight className="h-5 w-5 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-auto grid gap-2">
            {wa && <Button asChild variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
            {tel && <Button asChild variant="secondary"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button>}
          </div>
        </nav>
      </div>

      {/* TRANSIZIONE TRA PAGINE */}
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-50 grid place-items-center bg-primary text-primary-foreground transition-transform duration-500 ease-[cubic-bezier(.77,0,.18,1)] ${curtain ? "translate-y-0" : "-translate-y-full"}`}>
        <span className={`font-display text-3xl font-bold transition-all duration-500 ${curtain ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>{data.n}</span>
      </div>


      {page === "storia" ? (
        <div key="storia" className="pv-page-in relative z-10">
          <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden px-5 pb-16 pt-32 text-preview-hero">
            <img src={gallery[1 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="pv-media-overlay absolute inset-0 -z-10" />
            <div className="pv-media-copy mx-auto w-full max-w-5xl"><Eyebrow>La nostra storia</Eyebrow><h1 className="pv-hero-split-title mt-3 font-display text-5xl font-bold pv-md:text-7xl"><SplitTitle text={data.n} /></h1><p className="mt-4 max-w-xl text-lg opacity-90">{summary ?? extra.story}</p></div>
          </section>
          <section className="mx-auto max-w-4xl px-5 py-14 pv-md:py-24">
            <div className="relative border-l-2 border-primary/30 pl-8">
              {story.map(([title, text], i) => (
                <Reveal key={title} from={i % 2 ? "right" : "left"} delay={i * 100} className="relative mb-14">
                  <span className="absolute -left-[41px] top-1 grid h-5 w-5 place-items-center rounded-full bg-primary shadow-glow"><span className="h-2 w-2 rounded-full bg-primary-foreground" /></span>
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">Capitolo {i + 1}</p>
                  <h3 className="mt-1 font-display text-2xl font-bold pv-md:text-3xl">{title}</h3>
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
        <div key="menu" className="pv-page-in relative z-10">
          <section className="pv-media-copy relative isolate overflow-hidden px-5 pb-16 pt-32 text-center text-preview-hero">
            <img src={gallery[2 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="pv-media-overlay absolute inset-0 -z-10" />
            <Eyebrow>{extra.menuTitle}</Eyebrow><h1 className="pv-hero-split-title mt-3 font-display text-5xl font-bold pv-md:text-7xl"><SplitTitle text={extra.menuTitle} /></h1>
            <div className="mt-8 flex flex-wrap justify-center gap-2">{tabs.map((t) => <a key={t} href={`#m-${t}`} className="pv-menu-tab flex items-center rounded-full border border-border bg-card/80 px-4 py-1.5 text-sm text-card-foreground transition hover:bg-muted hover:text-foreground">{t}</a>)}</div>
          </section>
          <div className="mx-auto max-w-4xl px-5 py-12 pv-md:py-20">
            {tabs.map((t, ti) => (
              <section key={t} id={`m-${t}`} className="mb-16 scroll-mt-24">
                <Reveal from="left"><h2 className="flex items-center gap-4 font-display text-3xl font-bold">{t}<span className="h-px flex-1 bg-gradient-to-r from-primary to-transparent" /></h2></Reveal>
                <div className="mt-6 grid gap-4 pv-md:grid-cols-2">
                  {(extra.menu[t] ?? []).map((it, i) => (
                    <Reveal key={it.name} from="zoom" delay={i * 110}>
                      <Tilt max={10}><div className="group flex h-full gap-4 overflow-hidden rounded-2xl border bg-card p-3 shadow-card">
                        <img src={gallery[(ti + i) % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-24 w-24 shrink-0 rounded-xl object-cover transition duration-700 group-hover:scale-110 group-hover:rotate-3" />
                        <div className="flex flex-1 flex-col"><div className="flex items-start justify-between gap-2"><p className="font-semibold">{it.name}</p><span className="pv-price font-display font-bold text-primary">{it.price}</span></div><p className="mt-1 text-sm text-muted-foreground">{it.desc}</p></div>
                      </div></Tilt>
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
            <p className="text-center text-xs text-muted-foreground">Voci e prezzi di esempio: il listino vero lo inseriamo insieme.</p>
          </div>
        </div>
      ) : (<div key="home" className={`pv-page-in ${embedded ? "h-full" : ""}`}>
      {/* HERO: video a schermo intero con zoom e dissolvenza allo scroll */}
      {design.hero === "editorial" ? (
        <EditorialHero name={data.n} label={`${data.c} · ${data.t}`} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <p className="pv-drop max-w-xl text-base text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </EditorialHero>
      ) : design.hero === "poster" ? (
        <PillHero name={data.n} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <span className="pv-drop block w-fit rounded-full border bg-card px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">{data.c} · {data.t}</span>
          <p className="pv-drop mt-4 max-w-xl text-base text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </PillHero>
      ) : design.hero === "split" ? (
        <SplitHero name={data.n} label={`${data.c} · ${data.t}`} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <p className="pv-drop max-w-xl text-base text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </SplitHero>
      ) : (
      <VideoHero video={heroVideo} poster={heroPoster} embedded={embedded}>
        <div className="pv-media-copy pv-glass-panel w-fit max-w-4xl rounded-[2rem] border border-preview-hero/20 bg-preview-hero/5 p-6 backdrop-blur-md pv-md:p-10">
          <span className="pv-drop block w-fit rounded-full border bg-card/80 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-card-foreground">{data.c} · {data.t}</span>
          <h1 className="pv-hero-split-title mt-4 max-w-4xl font-display text-[2.6rem] font-bold leading-[0.95] tracking-tight pv-sm:text-6xl pv-md:text-8xl"><SplitTitle text={data.n} /></h1>
          <p className="pv-drop mt-4 max-w-xl text-base text-preview-hero/95 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
          {!embedded && <button onClick={() => jump("storia")} className="mt-10 block animate-bounce text-preview-hero/80" aria-label="Scorri"><ChevronDown className="h-7 w-7" /></button>}
        </div>
      </VideoHero>
      )}

      {/* Il contenuto scorre sopra il video */}
      <div className="pv-content-overlap relative z-10 -mt-12 overflow-clip rounded-t-[2rem]">

      {/* BARRA RAPIDA */}
      <nav aria-label="Azioni rapide" className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 text-sm [scrollbar-width:none]">
          <button onClick={() => { const el = document.getElementById("menu"); if (el) el.scrollIntoView(); else go("menu"); }} className="pv-quick-action shrink-0 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary">{extra.menuTitle}</button>
          {tel && <a href={`tel:${tel}`} className="pv-quick-action flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Phone className="h-4 w-4" />Chiama</a>}
          <a href={directions} target="_blank" rel="noreferrer" className="pv-quick-action flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Navigation className="h-4 w-4" />Indicazioni</a>
          <button onClick={() => document.getElementById("contatti")?.scrollIntoView()} className="pv-quick-action flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 py-2 font-medium transition hover:border-primary hover:text-primary"><Clock className="h-4 w-4" />Orari e contatti</button>
        </div>
      </nav>

      {/* TRUST BAR */}
      <section aria-label="In sintesi" className="border-b bg-card">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border pv-md:grid-cols-4">
          {[
            [data.v > 0 ? `${data.r.toFixed(1)} / 5` : "Nuovo online", data.v > 0 ? `${data.v} recensioni pubbliche` : "Voto non ancora disponibile"],
            [data.c, `a ${town}`],
            [todayLine ? "Orari pubblicati" : "Su appuntamento", todayLine ?? "Chiama per conferma"],
            [tel ? "Risposta diretta" : "Scrivici", data.p ?? "Dal modulo contatti"],
          ].map(([k, v]) => (
            <div key={k} className="bg-card px-5 py-6 pv-md:px-8 pv-md:py-8"><dt className="font-display text-lg font-semibold tracking-tight pv-md:text-xl">{k}</dt><dd className="pv-trust-dd pv-price mt-1 truncate text-sm text-muted-foreground">{v}</dd></div>
          ))}
        </dl>
      </section>

      {sector.callFirst && tel && (
        <section aria-label="Chiamata rapida" className="border-b bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-5 pv-sm:flex-row pv-sm:items-center pv-sm:justify-between">
            <p className="font-display text-lg font-semibold tracking-tight pv-md:text-xl">Hai un guasto adesso? Chiamaci e spiegaci il problema.</p>
            <Button asChild size="lg" variant="secondary" className="shrink-0"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button>
          </div>
        </section>
      )}

      {order.map((k) => typeof k === "string" ? <Fragment key={k}>{blocks[k]}</Fragment> : <Fragment key={k.id}>{info(k)}</Fragment>)}

      </div>
      </div>)}

      {/* CTA */}
      <section className="px-5 py-16 pv-md:py-24">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-8 overflow-hidden rounded-[calc(var(--radius)*1.5)] border bg-card p-6 pv-md:grid-cols-[1.2fr_1fr] pv-md:p-12">
          <div>
            <Eyebrow>{data.n}</Eyebrow>
            <h2 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{copy.cta}</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              {wa && <Button asChild size="lg" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />Scrivici su WhatsApp</a></Button>}
              {tel && <Button asChild size="lg" variant="outline"><a href={`tel:${tel}`}><Phone />Chiama ora</a></Button>}
            </div>
          </div>
          <div className="aspect-[1.85/1] w-full overflow-hidden rounded-full bg-muted"><AlwaysOnVideo src={MOOD_VIDEOS[theme]} poster={gallery[gallery.length - 1]!} lazy /></div>
        </Reveal>
      </section>
      {/* DEMO ACTIVATION CONTROL */}
      <PreviewActivation name={data.n} />
      {/* END DEMO ACTIVATION CONTROL */}
      <footer className="relative z-10 py-8 text-center text-xs text-muted-foreground">© {data.n} · {data.t}
        {!photos && data.sx && (data.sx.photos.length > 0 || data.sx.video) && (
          <span className="mt-2 block">Foto e video da <a href="https://pixabay.com" target="_blank" rel="noreferrer" className="underline underline-offset-2">Pixabay</a>{" — "}
            {Array.from(new Map([...(data.sx.video ? [data.sx.video] : []), ...data.sx.photos].map((m) => [m.by, m])).values()).slice(0, 6).map((m, i) => (
              <span key={m.by}>{i ? ", " : ""}<a href={m.url} target="_blank" rel="noreferrer" className="hover:underline">{m.by}</a></span>
            ))}</span>
        )}
      </footer>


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
      <div className="pv-chat-launcher fixed bottom-[5.5rem] right-3 z-40 flex flex-col items-end gap-3 pv-md:bottom-6 pv-md:right-6">
        {chatOpen && (
          <div role="dialog" aria-label="Assistente" className="pv-glass pv-chat-panel flex h-[28rem] w-[min(22rem,calc(100cqw_-_1.5rem))] flex-col overflow-hidden rounded-3xl">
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
        <button aria-label="Apri chat" onClick={() => setChatOpen((o) => !o)} className="pv-pulse grid h-12 w-12 place-items-center pv-md:h-14 pv-md:w-14 rounded-full bg-primary text-primary-foreground shadow-glow transition hover:scale-110">
          {chatOpen ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
        </button>
      </div>

      {/* STICKY MOBILE */}
      <div className={`pv-sticky-actions fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-2 border-t bg-background/95 p-3 backdrop-blur pv-md:hidden ${design.id === "editorial" ? "pv-editorial-actions" : ""}`}>
        {design.id === "editorial" ? (
          <>
            <Button variant="outline" onClick={() => page === "home" ? jump("menu") : go("menu")}><UtensilsCrossed />{extra.menuTitle}</Button>
            <Button onClick={book}><CalendarDays />Prenota</Button>
          </>
        ) : (
          <>
            {tel ? <Button asChild><a href={`tel:${tel}`}><Phone />Chiama</a></Button> : <Button asChild variant="outline"><a href={directions}><Navigation />Indicazioni</a></Button>}
            {wa ? <Button asChild variant="whatsapp" className="pv-shine"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button> : <Button asChild variant="secondary"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Mappa</a></Button>}
          </>
        )}
      </div>
    </div>
    </PreviewScrollContainer.Provider>
  );
}
