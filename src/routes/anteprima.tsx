import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties, type RefObject } from "react";
import { MapPin, Phone, Star, Clock, MessageCircle, Navigation, Check, Quote, ChevronDown, ChevronLeft, ChevronRight, Award, Heart, Sparkles, Instagram, Facebook, CalendarDays, Bot, X, Send, Menu, Users, Wrench, Hammer, Cog, Ruler, Drill, Settings, UtensilsCrossed, Pizza, ChefHat, Wine, Coffee, Soup, Scissors, Flower2, Brush, Droplet, Stethoscope, HeartPulse, Pill, Activity, Syringe, ShieldPlus, Plus, Minus, ArrowLeft, ArrowRight, Trash2, type LucideIcon } from "lucide-react";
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
const DAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const SHORT_DAYS = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
const SHORT_MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const TIME_SLOTS: Record<PreviewTheme, string[]> = {
  food: ["12:30", "13:30", "19:30", "20:00", "20:30", "21:30"],
  beauty: ["09:00", "10:30", "12:00", "15:00", "17:00", "18:30"],
  health: ["09:00", "10:00", "11:30", "15:00", "16:30", "18:00"],
  craft: ["08:30", "10:00", "12:00", "14:30", "16:30", "18:00"],
};
const QUICK_CHAT = ["Orari", "Dove siete", "Come prenoto", "Quanto costa"];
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
  const grow = useTransform(scrollYProgress, [0, 0.7], [1, 1.12]);
  const left = useTransform(scrollYProgress, [0, 0.7], ["0%", "-6%"]);
  const right = useTransform(scrollYProgress, [0, 0.7], ["0%", "6%"]);
  const words = name.trim().split(/\s+/);
  const [a, b] = words.length > 1
    ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")]
    : [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))];
  const isLong = name.trim().length > 26;
  const wordSize = isLong
    ? "text-[clamp(1.85rem,7.8cqw,3.4rem)] pv-md:text-[clamp(1.75rem,3.6cqw,3.3rem)]"
    : "text-[clamp(2.2rem,9.2cqw,4.5rem)] pv-md:text-[clamp(2rem,4.4cqw,4.4rem)]";
  return (
    <section ref={ref} className={`pv-pill-hero relative isolate overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <div className="absolute inset-0 -z-10">
        <AlwaysOnVideo src={video} poster={poster} />
      </div>
      <div className="pv-pill-overlay absolute inset-0 -z-10" />
      <svg aria-hidden="true" className="pv-pill-lines pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-10 ${95 - i * 9} C 30 ${80 - i * 9}, 60 ${105 - i * 11}, 110 ${60 - i * 8}`} fill="none" stroke="currentColor" strokeWidth={0.15 + (i % 3) * 0.08} />)}
      </svg>
      <div className={`mx-auto flex max-w-6xl flex-col items-center justify-center px-5 text-center ${embedded ? "min-h-full pb-28 pt-24" : "min-h-[100svh] pb-28 pt-24 pv-md:pb-24 pv-md:pt-28"}`}>
        <h1 className={`flex w-full max-w-full flex-col items-center gap-3 font-display font-extrabold leading-[0.98] tracking-[-0.04em] text-white ${isLong ? "pv-lg:flex-row pv-lg:justify-center pv-lg:gap-5" : "pv-md:flex-row pv-md:justify-center pv-md:gap-5"}`}>
          <motion.span style={{ x: left }} className={`min-w-0 max-w-full text-balance ${wordSize} ${isLong ? "pv-lg:text-right" : "pv-md:text-right"}`}><span className="pv-pill-word block">{a}</span></motion.span>
          <motion.span aria-hidden="true" style={{ scale: grow }} className="pv-pill-window relative hidden aspect-[2/1] w-[clamp(6.5rem,12cqw,11rem)] shrink-0 overflow-hidden rounded-full border border-white/50 bg-white/[0.08] pv-md:block" />
          <span aria-hidden="true" className="h-1 w-14 rounded-full bg-white/55 pv-md:hidden" />
          {b && <motion.span style={{ x: right }} className={`min-w-0 max-w-full text-balance ${wordSize} ${isLong ? "pv-lg:text-left" : "pv-md:text-left"}`}><span className="pv-pill-word block">{b}</span></motion.span>}
        </h1>
        <div className="pv-pill-copy pv-media-copy mt-7 flex w-full flex-col items-center [&>*]:mx-auto">{children}</div>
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
  const scrollToContent = () => (document.getElementById("menu") ?? document.getElementById("servizi") ?? document.querySelector(".pv-sheet section"))?.scrollIntoView({ behavior: "smooth" });
  return (
    <section ref={ref} className={`pv-editorial-hero relative isolate flex overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <motion.div style={{ scale }} className="absolute inset-0 -z-10 will-change-transform">
        <AlwaysOnVideo src={video} poster={poster} />
      </motion.div>
      <div className="pv-editorial-overlay absolute inset-0 -z-10" />
      <div className={`pv-media-copy mx-auto flex w-full max-w-7xl flex-col justify-end px-5 ${embedded ? "pb-28 pt-24" : "pb-36 pt-28 pv-md:px-10 pv-md:pb-24 pv-md:pt-36"}`}>
        <p className="pv-hero-chip pv-drop mb-5">{label}</p>
        <h1 className="pv-drop max-w-5xl text-balance font-display text-[clamp(2.8rem,11cqw,8rem)] font-medium leading-[0.92] tracking-[-0.05em] text-white">{name}</h1>
        <div className="pv-editorial-copy mt-6 max-w-2xl">{children}</div>
        {!embedded && <button type="button" onClick={scrollToContent} className="mt-8 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md transition hover:bg-white/20" aria-label="Scorri ai contenuti">Scopri di più <ChevronDown className="h-4 w-4" /></button>}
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
      <div className={`pv-media-copy mx-auto grid max-w-6xl items-center gap-10 px-5 pv-md:grid-cols-[1.05fr_1fr] pv-md:gap-14 ${embedded ? "min-h-full pb-28 pt-24" : "min-h-[100svh] pb-28 pt-24 pv-md:pb-28 pv-md:pt-28"}`}>
        <div className="min-w-0">
          <p className="pv-hero-chip pv-drop mb-5">{label}</p>
          <h1 className="pv-drop text-balance font-display text-[clamp(2.4rem,8.8cqw,6rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-white">{name}</h1>
          <div className="mt-6">{children}</div>
        </div>
        <motion.div style={{ y: lift }} className="relative mx-auto hidden w-full max-w-md pv-md:block">
          <motion.div style={{ scale }} className="relative flex aspect-[4/5] items-end overflow-hidden rounded-[2.25rem] border border-white/25 bg-preview-shade/30 p-5 shadow-card">
            <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-preview-shade/85 via-preview-shade/10 to-transparent" />
            <span className="pv-hero-badge relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"><MapPin className="h-4 w-4 shrink-0" />{label}</span>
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
    <section ref={ref} className={`relative isolate overflow-hidden text-preview-hero ${embedded ? "min-h-full" : "min-h-[100svh]"}`}>
      <motion.div style={{ scale, opacity, y }} className="absolute inset-0 -z-10 will-change-transform">
        <AlwaysOnVideo src={video} poster={poster} />
      </motion.div>
      <div className="pv-media-overlay absolute inset-0 -z-10" />
      <motion.div style={{ y: textY, opacity }} className={`pv-media-copy mx-auto flex min-h-full max-w-6xl flex-col justify-end px-5 will-change-transform ${embedded ? "pb-24 pt-24" : "min-h-[100svh] pb-36 pt-28 pv-md:pb-28 pv-md:pt-32"}`}>{children}</motion.div>
    </section>
  );
}

/** Swipeable 3D coverflow carousel (embla): side slides tilt back, the centred one comes forward. Tap the centre photo to open the lightbox. */
function StudioCarousel({ slides, onOpen }: { slides: { src: string; title: string }[]; onOpen: (index: number) => void }) {
  const [ref, api] = useEmblaCarousel({ loop: true, align: "center" });
  const [sel, setSel] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!api) return;
    const on = () => setSel(api.selectedScrollSnap());
    on(); api.on("select", on);
    return () => { api.off("select", on); };
  }, [api]);
  useEffect(() => {
    if (!api || !auto || hover) return;
    const id = window.setInterval(() => { if (!document.hidden) api.scrollNext(); }, 4200);
    return () => window.clearInterval(id);
  }, [api, auto, hover]);
  return (
    <div className="pv-carousel-stage relative mx-auto mt-10 max-w-5xl pv-md:mt-14" style={{ perspective: "1200px" }} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <div ref={ref} className="overflow-hidden" onPointerDown={() => setAuto(false)}>
        <div className="flex touch-pan-y">
          {slides.map((s, i) => {
            const d = ((i - sel + slides.length + slides.length / 2) % slides.length) - slides.length / 2;
            return (
              <div key={i} className="min-w-0 shrink-0 grow-0 basis-[84%] px-2 pv-md:basis-[58%]">
                <button type="button" aria-label={d === 0 ? `Ingrandisci foto ${i + 1}` : `Vai alla foto ${i + 1}`} onClick={() => { if (d === 0) onOpen(i); else api?.scrollTo(i); }}
                  className="pv-carousel-slide relative block w-full overflow-hidden rounded-[1.75rem] border border-white/15 text-left shadow-card transition-[transform,opacity] duration-500 ease-out"
                  style={{ transform: d === 0 ? "none" : `rotateY(${d < 0 ? 14 : -14}deg) scale(.88)`, opacity: d === 0 ? 1 : 0.55 }}>
                  <img src={s.src} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full object-cover pv-md:aspect-[16/11]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-preview-shade/90 via-preview-shade/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-preview-hero pv-md:p-7">
                    <p className="font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{s.title}</p>
                    <span className="hidden rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] backdrop-blur-md pv-sm:inline-flex">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" aria-label="Precedente" onClick={() => { setAuto(false); api?.scrollPrev(); }} className="grid h-11 w-11 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-card transition hover:border-primary hover:text-primary"><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex items-center gap-1">{slides.map((_, i) => <button type="button" key={i} aria-label={`Vai alla foto ${i + 1}`} onClick={() => { setAuto(false); api?.scrollTo(i); }} className="grid h-8 w-8 place-items-center"><span className={`block h-1.5 rounded-full bg-primary transition-all duration-300 ${i === sel ? "w-8" : "w-2.5 opacity-30"}`} /></button>)}</div>
        <button type="button" aria-label="Successiva" onClick={() => { setAuto(false); api?.scrollNext(); }} className="grid h-11 w-11 place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-card transition hover:border-primary hover:text-primary"><ChevronRight className="h-5 w-5" /></button>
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
  const container = useContext(PreviewScrollContainer);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rootEl = container?.current ?? null;
    const limit = () => (rootEl ? rootEl.getBoundingClientRect().bottom : window.innerHeight);
    const check = () => {
      if (el.getBoundingClientRect().top < limit() * 1.15) {
        el.classList.add("pv-in");
        return true;
      }
      return false;
    };
    if (check()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting || (e && e.boundingClientRect.top < limit())) {
          el.classList.add("pv-in");
          io.disconnect();
        }
      },
      { root: rootEl, threshold: 0, rootMargin: "0px 0px 15% 0px" },
    );
    io.observe(el);
    const scroller: HTMLElement | Window = rootEl ?? window;
    const onScroll = () => { if (check()) { io.disconnect(); scroller.removeEventListener("scroll", onScroll); } };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); scroller.removeEventListener("scroll", onScroll); };
  }, [container]);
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
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span aria-label={text}>
      {words.map((w, wi) => (
        <Fragment key={`${wi}-${w}`}>
          <span className="pv-letter-word inline-block whitespace-nowrap">
            {Array.from(w).map((ch, ci) => (
              <span key={ci} aria-hidden className="pv-letter" style={{ animationDelay: `${60 + Math.min(wi * 4 + ci, 14) * 22}ms` }}>{ch}</span>
            ))}
          </span>
          {wi < words.length - 1 && " "}
        </Fragment>
      ))}
    </span>
  );
}

function Stars({ r }: { r: number }) {
  return <div className="flex text-warning">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(r) ? "fill-current" : "opacity-40"}`} />)}</div>;
}

function Eyebrow({ children, center = false, light = false }: { children: ReactNode; center?: boolean; light?: boolean }) {
  return (
    <p className={`pv-eyebrow flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] ${light ? "text-preview-hero" : "text-primary"} ${center ? "justify-center" : ""}`}>
      <span aria-hidden="true" className="h-px w-7 shrink-0 bg-current opacity-50" />
      <span>{children}</span>
      {center && <span aria-hidden="true" className="h-px w-7 shrink-0 bg-current opacity-50" />}
    </p>
  );
}

function SectionHead({ eyebrow, title, text, center = false, className = "" }: {
  eyebrow: ReactNode; title?: ReactNode; text?: ReactNode; center?: boolean; className?: string;
}) {
  return (
    <div className={`pv-section-head ${center ? "mx-auto text-center" : ""} ${className}`}>
      <Eyebrow center={center}>{eyebrow}</Eyebrow>
      {title && <h2 className="mt-4 text-balance font-display text-3xl font-semibold tracking-tight pv-md:text-5xl">{title}</h2>}
      {text && <p className={`mt-4 text-base leading-relaxed text-muted-foreground ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>{text}</p>}
    </div>
  );
}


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
    <section ref={ref} aria-label="Servizi in dettaglio" className={`pv-service-scroll relative bg-muted text-foreground ${reduce ? "pv-service-native" : ""} ${embedded ? "pv-service-embedded" : ""}`} style={!reduce && viewportHeight > 0 ? ({ height: viewportHeight + pin, "--pv-scroll-height": `${viewportHeight}px` } as CSSProperties) : undefined}>
      <div className="pv-service-pin sticky top-0 flex h-[100svh] flex-col justify-center gap-4 overflow-hidden" style={viewportHeight > 0 ? { height: "var(--pv-scroll-height, 100svh)" } : undefined}>
        <FloatingField theme={theme} p={scrollYProgress} tone="text-muted-foreground/15" glow={false} />
        <p className="relative flex items-center gap-3 px-5 text-xs font-semibold uppercase tracking-[0.22em] opacity-65 pv-md:px-12"><span aria-hidden="true" className="h-px w-7 bg-current opacity-50" />{title}</p>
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
    <article className={`pv-service-card group relative shrink-0 overflow-hidden rounded-[1.75rem] border border-white/10 shadow-card ${small ? "h-[24svh] w-[60cqw] pv-md:w-[30cqw]" : "h-[38svh] w-[78cqw] pv-md:w-[42cqw]"}`}>
      <img src={it.src} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition duration-1000 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-preview-shade via-preview-shade/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-preview-hero pv-md:p-8">
        {n && <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 px-2.5 font-display text-xs font-semibold tracking-wider backdrop-blur-md">0{n}</span>}
        <h3 className={`font-display font-bold tracking-tight ${n ? "mt-3" : ""} ${small ? "text-lg pv-md:text-2xl" : "text-2xl pv-md:text-4xl"}`}>{it.title}</h3>
        {!small && <p className="mt-2 max-w-lg text-sm leading-relaxed opacity-85">{it.text}</p>}
      </div>
    </article>
  );
}

/** Masonry photo wall: tapping a tile opens the shared lightbox. */
function Mosaic({ photos, onOpen }: { photos: string[]; onOpen: (index: number) => void }) {
  const tiles = Array.from({ length: 6 }, (_, i) => photos[i % photos.length]!);
  const spans = ["pv-md:col-span-2 pv-md:row-span-2", "", "", "pv-md:row-span-2", "", "pv-md:col-span-2"];
  return (
    <div className="grid auto-rows-[9rem] grid-cols-2 gap-3 pv-md:auto-rows-[12rem] pv-md:gap-4 pv-md:grid-cols-4">
      {tiles.map((src, i) => (
        <Reveal key={i} from="zoom" delay={i * 80} className={spans[i] ?? ""}>
          <button onClick={() => onOpen(i % photos.length)} aria-label={`Apri foto ${i + 1}`} className="group relative h-full w-full overflow-hidden rounded-[1.15rem] border border-foreground/5 shadow-card">
            <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
            <span className="absolute inset-0 bg-gradient-to-t from-preview-shade/40 via-transparent to-transparent opacity-70 transition group-hover:opacity-100" />
            <span className="pv-tile-hint absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-preview-shade/45 text-preview-hero opacity-0 transition group-hover:opacity-100"><Plus className="h-4 w-4" /></span>
          </button>
        </Reveal>
      ))}
    </div>
  );
}

const SERVICE_TEXT: Record<PreviewTheme, string[]> = {
  food: ["Ingredienti scelti ogni mattina e ricette preparate al momento.", "Porzioni generose, sapori veri, niente scorciatoie.", "Perfetto per una cena tra amici o un pranzo veloce.", "Chiedi consiglio: ti diciamo cosa provare oggi."],
  beauty: ["Consulenza iniziale per capire cosa ti serve davvero.", "Prodotti professionali e tecniche aggiornate.", "Un ambiente rilassante, senza fretta.", "Consigli pratici per mantenere il risultato a casa."],
  health: ["Ascolto, valutazione e un percorso spiegato con chiarezza.", "Strumenti aggiornati e protocolli seri.", "Appuntamenti puntuali e attese ridotte.", "Ti seguiamo anche dopo, passo dopo passo."],
  craft: ["Diagnosi accurata e preventivo chiaro prima di iniziare.", "Attrezzatura professionale e ricambi di qualità.", "Tempi certi: ti aggiorniamo a ogni passaggio.", "Lavoro pulito, garantito e controllato."],
};

type LightboxState = { photos: string[]; index: number; label: string };

/** Full-screen photo lightbox: swipe, arrow keys, thumbnail strip and counter. */
function Lightbox({ photos, index, label, onIndex, onClose }: { photos: string[]; index: number; label: string; onIndex: (index: number) => void; onClose: () => void }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = photos.length;
  const go = (dir: number) => onIndex((index + dir + count) % count);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
      else if (e.key === "ArrowRight") onIndex((index + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onIndex, onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Foto di ${label}`} className="pv-layer-fill pv-fade-in inset-0 z-[85] flex flex-col bg-preview-shade/95 text-preview-hero backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 pv-sm:px-6">
        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tabular-nums backdrop-blur-md">{index + 1} / {count}</span>
        <button type="button" aria-label="Chiudi foto" onClick={onClose} autoFocus className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md transition hover:bg-white/20"><X className="h-5 w-5" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pv-sm:px-20"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => { const s = start.current; start.current = null; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); }}>
        {count > 1 && <button type="button" aria-label="Foto precedente" onClick={() => go(-1)} className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-preview-shade/65 backdrop-blur-md transition hover:bg-white/15 pv-sm:left-5"><ChevronLeft className="h-5 w-5" /></button>}
        <img key={index} src={photos[index]} alt="" draggable={false} referrerPolicy="no-referrer" className="pv-lightbox-img max-h-full max-w-full select-none rounded-2xl object-contain shadow-glow" />
        {count > 1 && <button type="button" aria-label="Foto successiva" onClick={() => go(1)} className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-preview-shade/65 backdrop-blur-md transition hover:bg-white/15 pv-sm:right-5"><ChevronRight className="h-5 w-5" /></button>}
      </div>
      {count > 1 && (
        <div className="flex items-center justify-center gap-2 overflow-x-auto px-4 pb-5 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((p, i) => (
            <button key={i} type="button" aria-label={`Vai alla foto ${i + 1}`} onClick={() => onIndex(i)} className={`h-11 w-11 shrink-0 overflow-hidden rounded-[0.7rem] border-2 transition ${i === index ? "scale-105 border-white" : "border-white/15 opacity-55 hover:opacity-90"}`}>
              <img src={p} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Interactive booking sheet: pick services, day, time and party size, then send the recap on WhatsApp. */
function BookingWizard({ name, theme, menu, services, wa, tel, initialItems = [], initialDay = 0, closedDays = [], onClose }: {
  name: string; theme: PreviewTheme; menu: Record<string, Item[]>; services: string[]; wa?: string | undefined; tel?: string | undefined;
  initialItems?: string[]; initialDay?: number; closedDays?: number[]; onClose: () => void;
}) {
  const isFood = theme === "food";
  const options: { name: string; price?: string; group?: string }[] = Object.entries(menu).flatMap(([group, items]) => items.map((it) => ({ name: it.name, price: it.price, group })));
  const choices = options.length ? options : services.map((s) => ({ name: s, price: undefined, group: undefined }));
  const startRef = useRef(new Date());
  const days = Array.from({ length: 8 }, (_, i) => {
    const dt = new Date(startRef.current.getFullYear(), startRef.current.getMonth(), startRef.current.getDate() + i);
    const wd = dt.getDay();
    return { offset: i, short: SHORT_DAYS[wd]!, num: dt.getDate(), month: SHORT_MONTHS[dt.getMonth()]!, closed: closedDays.includes(i % 7) };
  });
  const openFrom = (from: number) => {
    const start = Math.max(0, Math.min(7, from));
    for (let k = 0; k < days.length; k++) {
      const d = days[(start + k) % days.length]!;
      if (!d.closed) return d.offset;
    }
    return start;
  };
  const [step, setStep] = useState(0);
  const [items, setItems] = useState<string[]>(initialItems);
  const [dayIdx, setDayIdx] = useState(() => openFrom(initialDay));
  const [time, setTime] = useState<string | null>(null);
  const [people, setPeople] = useState(2);
  const [who, setWho] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [canCopy, setCanCopy] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const day = days[dayIdx]!;
  const whenText = `${day.short} ${day.num} ${day.month}${time ? ` alle ${time}` : ""}${isFood ? ` · ${people} ${people === 1 ? "persona" : "persone"}` : ""}`;
  const message = [
    `Ciao ${name}, sono ${who.trim() || "un cliente"}.`,
    items.length ? `Vorrei prenotare: ${items.join(", ")}.` : "Vorrei fare una prenotazione.",
    `Quando: ${day.short} ${day.num} ${day.month}${time ? ` alle ${time}` : " (orario da concordare)"}${isFood ? `, ${people} ${people === 1 ? "persona" : "persone"}` : ""}.`,
    note.trim() ? `Nota: ${note.trim()}` : "",
  ].filter(Boolean).join("\n");
  const toggle = (n: string) => setItems((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));
  const steps = ["Cosa", "Quando", "Riepilogo"];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => { panelRef.current?.focus({ preventScroll: true }); setCanCopy(!!navigator.clipboard); }, []);
  const copy = () => {
    if (!navigator.clipboard) return;
    void navigator.clipboard.writeText(message).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => undefined);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={`Prenota da ${name}`} className="pv-layer-fill z-[80] flex items-end justify-center pv-sm:items-center pv-sm:p-4">
      <div aria-hidden="true" onClick={onClose} className="pv-fade-in absolute inset-0 bg-preview-shade/65 backdrop-blur-sm" />
      <div ref={panelRef} tabIndex={-1} className="pv-sheet-up relative flex max-h-[94%] w-full max-w-lg flex-col overflow-hidden rounded-t-[2rem] border border-foreground/10 bg-background text-foreground shadow-[var(--pv-elev-lg)] outline-hidden pv-sm:max-h-[90%] pv-sm:rounded-[2rem]">
        <header className="relative shrink-0 overflow-hidden bg-preview-shade px-5 pb-5 pt-5 text-preview-hero pv-sm:px-7">
          <span aria-hidden="true" className="mx-auto mb-4 block h-1.5 w-10 rounded-full bg-white/30 pv-sm:hidden" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-accent/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-10 bottom-0 h-32 w-32 rounded-full bg-primary/40 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="pv-hero-chip">Prenotazione</p>
              <p className="mt-3 truncate font-display text-xl font-semibold tracking-tight pv-sm:text-2xl">{name}</p>
            </div>
            <button type="button" aria-label="Chiudi prenotazione" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20"><X className="h-5 w-5" /></button>
          </div>
          <ol className="relative mt-5 grid grid-cols-3 gap-2">
            {steps.map((label, i) => (
              <li key={label}>
                <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className={`w-full text-left ${i > step ? "cursor-default" : ""}`}>
                  <span className={`block h-1 rounded-full transition ${i <= step ? "bg-white" : "bg-white/20"}`} />
                  <span className={`mt-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] ${i === step ? "text-white" : "text-white/55"}`}>{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 pv-sm:px-7">
          {step === 0 && (
            <div>
              <h3 className="font-semibold tracking-tight">Cosa vuoi prenotare?</h3>
              <p className="mt-1 text-sm text-muted-foreground">Scegli una o più voci: puoi anche decidere dopo.</p>
              <div className="mt-4 grid gap-2">
                {choices.map((o, i) => {
                  const on = items.includes(o.name);
                  return (
                    <button key={`${i}-${o.name}`} type="button" aria-pressed={on} onClick={() => toggle(o.name)} className={`pv-pick flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${on ? "pv-pick-on" : ""}`}>
                      <span className="pv-pick-mark grid h-8 w-8 shrink-0 place-items-center rounded-full border">{on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug">{o.name}</span>
                        {o.group && <span className="mt-0.5 block text-xs text-muted-foreground">{o.group}</span>}
                      </span>
                      {o.price && <span className="pv-price shrink-0 text-sm font-semibold text-primary">{o.price}</span>}
                    </button>
                  );
                })}
              </div>
              {items.length > 0 && <p className="mt-3 text-xs font-semibold text-primary">{items.length} {items.length === 1 ? "voce selezionata" : "voci selezionate"}</p>}
            </div>
          )}
          {step === 1 && (
            <div>
              <h3 className="font-semibold tracking-tight">Quando ti va?</h3>
              <p className="mt-1 text-sm text-muted-foreground">Scegli giorno e orario: ti confermiamo subito.</p>
              <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {days.map((d, i) => (
                  <button key={d.offset} type="button" disabled={d.closed} onClick={() => setDayIdx(i)} aria-pressed={i === dayIdx} aria-label={`${i === 0 ? "Oggi" : d.short} ${d.num} ${d.month}${d.closed ? ", chiuso" : ""}`} className={`pv-day-chip flex w-[3.4rem] shrink-0 flex-col items-center gap-0.5 rounded-2xl border px-2 py-2.5 ${i === dayIdx ? "pv-day-chip-on" : ""} ${d.closed ? "pv-day-chip-off" : ""}`}>
                    <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em]">{i === 0 ? "Oggi" : d.short}</span>
                    <span className="font-display text-lg font-bold leading-none">{d.num}</span>
                    <span className="text-[0.6rem] uppercase opacity-70">{d.closed ? "Chiuso" : d.month}</span>
                  </button>
                ))}
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Orario</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TIME_SLOTS[theme].map((t) => (
                  <button key={t} type="button" onClick={() => setTime(time === t ? null : t)} aria-pressed={time === t} className={`pv-slot rounded-xl border py-2.5 text-sm font-semibold tabular-nums transition ${time === t ? "pv-slot-on" : ""}`}>{t}</button>
                ))}
              </div>
              {isFood && (
                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-card p-3 pl-4">
                  <span className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-primary" />Persone</span>
                  <span className="flex items-center gap-2">
                    <button type="button" aria-label="Una persona in meno" onClick={() => setPeople((p) => Math.max(1, p - 1))} className="grid h-10 w-10 place-items-center rounded-full border border-foreground/10 transition hover:border-primary hover:text-primary"><Minus className="h-4 w-4" /></button>
                    <span className="w-7 text-center font-display text-lg font-bold tabular-nums" aria-live="polite">{people}</span>
                    <button type="button" aria-label="Una persona in più" onClick={() => setPeople((p) => Math.min(12, p + 1))} className="grid h-10 w-10 place-items-center rounded-full border border-foreground/10 transition hover:border-primary hover:text-primary"><Plus className="h-4 w-4" /></button>
                  </span>
                </div>
              )}
              <p className="mt-4 text-xs text-muted-foreground">Non sai ancora l’orario? Puoi inviare la richiesta e concordarlo su WhatsApp.</p>
            </div>
          )}
          {step === 2 && (
            <div>
              <h3 className="font-semibold tracking-tight">Ultimo passo</h3>
              <p className="mt-1 text-sm text-muted-foreground">Controlla il riepilogo e invia la richiesta.</p>
              <label className="mt-4 block">
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Il tuo nome</span>
                <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Nome e cognome" autoComplete="name" className="mt-1.5 h-11 w-full rounded-xl border border-foreground/10 bg-background px-4 text-sm outline-hidden transition placeholder:text-muted-foreground/75 focus:border-primary focus:ring-2 focus:ring-primary/25" />
              </label>
              <label className="mt-3 block">
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Note (facoltativo)</span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={isFood ? "Allergie, seggiolone, tavolo esterno…" : "Preferenze o dettagli utili"} className="mt-1.5 min-h-16 w-full resize-none rounded-xl border border-foreground/10 bg-background px-4 py-2.5 text-sm outline-hidden transition placeholder:text-muted-foreground/75 focus:border-primary focus:ring-2 focus:ring-primary/25" />
              </label>
              <div className="pv-ticket mt-4 rounded-2xl border border-dashed border-foreground/20 bg-card p-4">
                <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Riepilogo</p><span className="rounded-full bg-primary/10 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-primary">Bozza</span></div>
                <dl className="mt-3 grid gap-2.5 text-sm">
                  <div className="flex items-start justify-between gap-3"><dt className="shrink-0 text-muted-foreground">Servizi</dt><dd className="min-w-0 text-right font-semibold">{items.length ? items.join(", ") : "Da definire"}</dd></div>
                  <div className="flex items-start justify-between gap-3"><dt className="shrink-0 text-muted-foreground">Quando</dt><dd className="min-w-0 text-right font-semibold">{whenText}</dd></div>
                  <div className="flex items-start justify-between gap-3"><dt className="shrink-0 text-muted-foreground">Nome</dt><dd className="min-w-0 break-words text-right font-semibold">{who.trim() || "Da indicare"}</dd></div>
                  {note.trim() && <div className="flex items-start justify-between gap-3"><dt className="shrink-0 text-muted-foreground">Note</dt><dd className="min-w-0 break-words text-right font-semibold">{note.trim()}</dd></div>}
                </dl>
                {canCopy && (
                  <button type="button" onClick={copy} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}{copied ? "Testo copiato" : "Copia il testo del messaggio"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <footer className="flex shrink-0 items-center gap-2 border-t border-foreground/10 bg-background/95 px-5 py-4 pv-sm:px-7">
          {step > 0 && <Button type="button" variant="outline" className="pv-cta h-11 shrink-0 px-4" onClick={() => setStep((s) => Math.max(0, s - 1))}><ArrowLeft />Indietro</Button>}
          {step < 2 ? (
            <Button type="button" className="pv-cta h-11 min-w-0 flex-1 shadow-glow" onClick={() => setStep((s) => Math.min(2, s + 1))}>Continua<ArrowRight /></Button>
          ) : wa ? (
            <Button asChild variant="whatsapp" className="pv-cta h-11 min-w-0 flex-1 px-4"><a href={`${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><MessageCircle />Invia su WhatsApp</a></Button>
          ) : tel ? (
            <Button asChild className="pv-cta h-11 min-w-0 flex-1 px-4 shadow-glow"><a href={`tel:${tel}`}><Phone />Chiama {tel}</a></Button>
          ) : (
            <p className="text-xs text-muted-foreground">Contatta l’attività per completare la prenotazione.</p>
          )}
        </footer>
      </div>
    </div>
  );
}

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
      const scrollAfter = () => {
        if (hash) window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 90);
        else if (embedded) scrollContainer.current?.scrollTo({ top: 0 });
        else window.scrollTo(0, 0);
        setTimeout(() => setCurtain(false), 80);
      };
      if (embedded) {
        setEmbeddedPage(to);
        scrollAfter();
        return;
      }
      const nextPage = to === "home" ? undefined : to;
      const navigation = publicId
        ? navigate({ to: "/p/$id", params: { id: publicId }, search: { pg: nextPage } })
        : navigate({ to: "/anteprima", search: { d, pg: nextPage } });
      navigation.then(scrollAfter);
    }, 450);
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
  const [picked, setPicked] = useState<string[]>([]);
  const [wizard, setWizard] = useState<{ items: string[]; day: number } | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [hoursSel, setHoursSel] = useState(0);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatSeen, setChatSeen] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);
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
    const on = () => {
      const top = embedded ? scrollContainer.current?.scrollTop ?? 0 : window.scrollY;
      setScrolled(top > 40);
      if (embedded && rootRef.current) rootRef.current.style.setProperty("--pv-scroll-y", `${top}px`);
    };
    source?.addEventListener("scroll", on, { passive: true });
    on();
    setToday(DAYS[new Date().getDay()] ?? null);
    return () => source?.removeEventListener("scroll", on);
  }, [embedded]);
  useEffect(() => {
    if (!menuOpen && !bookOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenuOpen(false); setBookOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, bookOpen]);
  const modalOpen = menuOpen || bookOpen || wizard !== null || lightbox !== null;
  useEffect(() => {
    if (!modalOpen) return;
    const scroller = embedded ? scrollContainer.current : null;
    const el: HTMLElement | null = scroller ?? (typeof document === "undefined" ? null : document.body);
    if (!el) return;
    const previous = el.style.overflow;
    el.style.overflow = "hidden";
    return () => { el.style.overflow = previous; };
  }, [modalOpen, embedded]);
  useEffect(() => { const el = chatScrollRef.current; if (el) el.scrollTop = el.scrollHeight; }, [chat, chatBusy, chatOpen]);
  const fallbackPool = IMAGES[data ? themeFor(data.c) : "craft"];
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let cursor = 0;
    const repair = (img: HTMLImageElement) => {
      const current = img.getAttribute("src") ?? "";
      if (fallbackPool.includes(current)) return;
      if (img.dataset["pvFallbackSrc"] === current) return;
      img.dataset["pvFallbackSrc"] = current;
      img.src = fallbackPool[cursor++ % fallbackPool.length]!;
    };
    const onErr = (e: Event) => {
      if (e.target instanceof HTMLImageElement) repair(e.target);
    };
    el.addEventListener("error", onErr, true);
    el.querySelectorAll("img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0) repair(img);
    });
    return () => el.removeEventListener("error", onErr, true);
  }, [fallbackPool]);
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
  const send = (raw?: string) => {
    const q = (raw ?? ask).trim();
    if (!q || chatBusy) return;
    setChat((c) => [...c, { me: true, t: q }]);
    setAsk("");
    setChatBusy(true);
    window.setTimeout(() => { setChat((c) => [...c, { me: false, t: assistantReply(data, q) }]); setChatBusy(false); }, 700);
  };
  const tabs = Object.keys(extra.menu);
  const activeTab = Math.min(tab, Math.max(0, tabs.length - 1));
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
  const tel = data.p?.replace(/[^\d+]/g, "") || undefined;
  const waSource = data.custom?.whatsapp !== undefined ? data.custom.whatsapp : data.p;
  const waDigits = waSource?.replace(/\D/g, "") ?? "";
  const wa = waDigits ? `https://wa.me/${waDigits.replace(/^(?!39)/, "39")}` : undefined;
  const openWizard = (items: string[] = [], day = 0) => { setMenuOpen(false); setChatOpen(false); if (cal) { setBookOpen(true); return; } setWizard({ items, day }); };
  const book = () => openWizard();
  const togglePick = (item: string) => setPicked((cur) => (cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item]));
  const openLightbox = (photosList: string[], index: number, label: string) => setLightbox({ photos: photosList, index, label });
  const directions = `https://www.openstreetmap.org/?mlat=${data.lat}&mlon=${data.lng}#map=16/${data.lat}/${data.lng}`;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${data.lng-0.01},${data.lat-0.006},${data.lng+0.01},${data.lat+0.006}&layer=mapnik&marker=${data.lat},${data.lng}`;
  const todayLine = today ? data.h?.find((l) => l.toLowerCase().startsWith(today)) : undefined;
  const todayHours = todayLine ? (todayLine.split(": ").slice(1).join(": ") || todayLine) : undefined;
  const live = now ? openStatus(data.h, now) : null;
  const week = now ? Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const wd = dt.getDay();
    const line = data.h?.find((l) => l.toLowerCase().startsWith(DAYS[wd]!)) ?? null;
    const closed = !line || /chiuso/i.test(line);
    return { offset: i, wd, num: dt.getDate(), month: SHORT_MONTHS[dt.getMonth()]!, short: SHORT_DAYS[wd]!, hours: line ? line.slice(line.indexOf(":") + 1).trim() || line : "Chiuso", closed };
  }) : [];
  const selectedDay = week[Math.min(hoursSel, Math.max(0, week.length - 1))];
  const weekKnown = week.some((d) => !d.closed);
  const hoursBookDay = (() => {
    if (!week.length) return 0;
    const start = selectedDay && !selectedDay.closed ? hoursSel : (hoursSel + 1) % week.length;
    for (let k = 0; k < week.length; k++) {
      const d = week[(start + k) % week.length]!;
      if (!d.closed) return d.offset;
    }
    return 0;
  })();
  const perks = strengths(data);
  const reqText = `Ciao ${data.n}, sono ${req.name || "…"}.${req.when ? ` Vorrei ${theme === "food" ? "prenotare per" : "un appuntamento il"} ${req.when}.` : ""} ${req.msg}`.trim();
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
  const menuNavLabel = sectionLinks.some(([label]) => label.toLowerCase() === extra.menuTitle.toLowerCase())
    ? "Listino e prezzi"
    : extra.menuTitle;
  const links: [string, () => void][] = [["Home", () => jump()], ...sectionLinks, [menuNavLabel, () => { setMenuOpen(false); go("menu"); }], ["La nostra storia", () => { setMenuOpen(false); go("storia"); }], ["Contattaci", () => jump("contatti")]];
  const slides = Array.from({ length: Math.max(4, gallery.length) }, (_, i) => ({ src: gallery[i % gallery.length]!, title: copy.services[i % copy.services.length] ?? data.n }));
  const heroBadges = (
    <div className={`mt-6 flex flex-wrap gap-2.5 ${design.hero === "poster" ? "justify-center" : ""}`}>
      {data.v > 0 && <div className="pv-hero-badge pv-float flex w-fit items-center gap-2.5 rounded-full px-4 py-2.5 text-[0.8rem]"><Stars r={data.r} /><span className="font-semibold">{data.r.toFixed(1)}</span><span className="opacity-80">· {data.v} recensioni</span></div>}
      {live ? <div className="pv-hero-badge flex w-fit items-center gap-2.5 rounded-full px-4 py-2.5 text-[0.8rem]"><span className="relative flex h-2.5 w-2.5"><span className={`absolute inset-0 rounded-full ${live.open ? "animate-ping bg-success" : ""}`} /><span className={`relative h-2.5 w-2.5 rounded-full ${live.open ? "bg-success" : "bg-warning"}`} /></span>{live.label}</div>
        : todayHours && <div className="pv-hero-badge flex w-fit items-center gap-2.5 rounded-full px-4 py-2.5 text-[0.8rem]"><span className="h-2.5 w-2.5 rounded-full bg-success" />Oggi: {todayHours}</div>}
    </div>
  );
  const heroActions = (
    <div className={`pv-drop mt-8 flex w-full flex-col gap-3 pv-sm:flex-row pv-sm:flex-wrap ${design.hero === "poster" ? "pv-sm:justify-center" : ""}`} style={{ animationDelay: "350ms" }}>
      {sector.callFirst && tel ? (
        <Button asChild size="lg" className="pv-cta pv-shine w-full shadow-glow pv-sm:w-auto"><a href={`tel:${tel}`}><Phone />{copy.cta}</a></Button>
      ) : (
        <Button size="lg" className="pv-cta pv-shine w-full shadow-glow pv-sm:w-auto" onClick={book}><CalendarDays />{copy.cta}</Button>
      )}
      {wa && <Button asChild size="lg" variant="whatsapp" className="pv-cta pv-shine w-full pv-sm:w-auto"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
      <Button asChild size="lg" variant="outline" className="pv-cta pv-hero-ghost hidden w-full pv-md:inline-flex pv-md:w-auto"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
    </div>
  );

  const flow = sector.flow;
  const fieldClass = "h-11 w-full rounded-xl border border-foreground/10 bg-background/80 px-4 text-sm outline-hidden transition placeholder:text-muted-foreground/75 focus:border-primary focus:ring-2 focus:ring-primary/25";
  const info = (b: InfoBlock) => (
    <section id={b.id} aria-label={b.eyebrow} className={`scroll-mt-28 px-5 py-16 pv-md:py-28 ${b.look === "cards" ? "pv-band" : ""}`}>
      <div className={`mx-auto max-w-6xl ${b.look === "rows" ? "grid gap-10 pv-md:grid-cols-[0.8fr_1.2fr] pv-md:gap-16" : ""}`}>
        <Reveal className={b.look === "rows" ? "pv-md:sticky pv-md:top-28 pv-md:self-start" : "max-w-2xl"}>
          <SectionHead eyebrow={b.eyebrow} title={fill(b.title)} text={b.text ? fill(b.text) : undefined} />
          {b.action === "book" && <Button className="pv-cta mt-6 shadow-glow" onClick={book}><CalendarDays />{copy.cta}</Button>}
          {b.action === "call" && (tel ? <Button asChild className="pv-cta mt-6 shadow-glow"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button> : <Button className="pv-cta mt-6 shadow-glow" onClick={book}><CalendarDays />{copy.cta}</Button>)}
          {b.action === "social" && data.ig && <Button asChild variant="secondary" className="pv-cta mt-6"><a href={data.ig} target="_blank" rel="noreferrer"><Instagram />Seguici su Instagram</a></Button>}
        </Reveal>
        <div className="min-w-0">
          {b.look === "rows" && (
            <ul className="border-t border-foreground/10">
              {b.items.map(([t, d], i) => (
                <li key={t} className="pv-list-row border-b border-foreground/10 py-6">
                  <Reveal delay={i * 80}>
                    <div className="flex items-start gap-4">
                      <span className="mt-1 font-display text-xs font-bold tabular-nums tracking-wider text-primary">0{i + 1}</span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{fill(t)}</h3>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{fill(d)}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
          {b.look === "cards" && (
            <ul className={`mt-8 grid gap-4 pv-sm:grid-cols-2 ${b.items.length === 4 ? "pv-lg:grid-cols-4" : "pv-lg:grid-cols-3"}`}>
              {b.items.map(([t, d], i) => (
                <li key={t} className="h-full">
                  <Reveal delay={i * 80} className="h-full">
                    <div className="pv-card pv-lift h-full p-5 pv-md:p-6">
                      <Check className="h-5 w-5 text-primary" />
                      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight">{fill(t)}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fill(d)}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
          {b.look === "steps" && (
            <ol className="mt-8 grid gap-4 pv-md:grid-cols-3">
              {b.items.map(([t, d], i) => (
                <li key={t} className="h-full">
                  <Reveal delay={i * 120} className="h-full">
                    <div className="pv-card pv-lift relative h-full overflow-hidden p-5 pv-md:p-7">
                      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary/70 to-accent" />
                      <span className="font-display text-xs font-bold tracking-[0.18em] text-primary">0{i + 1}</span>
                      <h3 className="mt-3 font-display text-xl font-semibold tracking-tight">{fill(t)}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fill(d)}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          )}
          {b.look === "chips" && (
            <ul className="mt-8 flex flex-wrap gap-2">
              {b.items.map(([t, d]) => <li key={t} className="rounded-full border border-foreground/10 bg-card px-4 py-2.5 text-sm shadow-sm"><span className="font-semibold">{fill(t)}</span><span className="text-muted-foreground"> · {fill(d)}</span></li>)}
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
      <section aria-label="In breve" className="relative mx-auto max-w-5xl px-5 py-20 pv-md:py-36">
        <Eyebrow>{data.c} a {town}</Eyebrow>
        <div className="mt-7"><ScrollStatement text={`${data.n} è il posto dove ${sector.statement}. Qui a ${town}, ogni giorno.`} /></div>
      </section>
    </>),
    story: (<>
      <section id="storia" className="scroll-mt-28 mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 pv-md:grid-cols-[1.05fr_0.95fr] pv-md:gap-20 pv-md:py-32">
        <Reveal from="up">
          <SectionHead eyebrow={ttl("story", 0, "Chi siamo")} title={<>{data.n} a {town}</>} />
          <p className="mt-5 max-w-prose text-base leading-relaxed text-muted-foreground pv-md:text-lg">{ai ? extra.story : summary ?? extra.story}</p>
          <dl className="mt-8 grid gap-3 pv-sm:grid-cols-2">
            <div className="pv-card flex items-start gap-3 p-4">
              <span className="pv-icon-tile h-10 w-10"><MapPin className="h-4 w-4" /></span>
              <div className="min-w-0"><dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Dove</dt><dd className="mt-1 text-sm font-semibold leading-snug">{data.a}</dd></div>
            </div>
            <div className="pv-card flex items-start gap-3 p-4">
              <span className="pv-icon-tile h-10 w-10"><Clock className="h-4 w-4" /></span>
              <div className="min-w-0"><dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Oggi</dt><dd className="mt-1 text-sm font-semibold leading-snug">{todayHours ?? "Orari su richiesta"}</dd></div>
            </div>
          </dl>
        </Reveal>
        <Reveal from="up" delay={120}>
          <figure className="relative">
            <div className="pv-card overflow-hidden p-2 pv-md:p-3">
              <img src={gallery[1] ?? gallery[0]} alt={`${data.n} a ${town}`} loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full rounded-[calc(var(--radius)*1.1)] object-cover pv-md:aspect-[4/5]" />
            </div>
            <figcaption className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-card/90 px-4 py-3 shadow-card backdrop-blur-md">
              <span className="truncate font-display text-sm font-semibold">{data.n}</span>
              <span className="shrink-0 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{data.c}</span>
            </figcaption>
          </figure>
        </Reveal>
      </section>
    </>),
    carousel: (<>
      {gallery.length > 1 && (
        <section id="studio" className="pv-band scroll-mt-28 overflow-hidden py-16 text-foreground pv-md:py-28">
          <Reveal className="px-5"><SectionHead center eyebrow={ttl("carousel", 0, sector.place)} title={ttl("carousel", 1, "Guarda dove ti aspettiamo")} text="Trascina o usa le frecce: tocca la foto centrale per ingrandirla." /></Reveal>
          <StudioCarousel slides={slides} onOpen={(i) => openLightbox(gallery, i % gallery.length, data.n)} />
          {plan && data.ig && <p className="mt-8 text-center"><Button asChild variant="secondary" className="pv-cta"><a href={data.ig} target="_blank" rel="noreferrer"><Instagram />Altre foto su Instagram</a></Button></p>}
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
      <section id="servizi" className="scroll-mt-28 px-5 py-16 pv-md:py-32">
        <div className={`mx-auto grid max-w-6xl gap-10 ${flow === "showcase" ? "" : "pv-md:grid-cols-[0.78fr_1.22fr] pv-md:gap-16"}`}>
          <Reveal className={flow === "showcase" ? "max-w-2xl" : "pv-md:sticky pv-md:top-28 pv-md:self-start"}>
            <SectionHead eyebrow="Servizi" title={sector.head} text="Scegli quello che ti serve e scrivici: ti rispondiamo noi, direttamente." />
          </Reveal>
          {flow === "showcase" ? (
            <ol className="grid gap-5 pv-sm:grid-cols-2 pv-lg:grid-cols-3">
              {copy.services.map((s, i) => (
                <li key={s} className="h-full">
                  <Reveal delay={i * 80} from="up" className="h-full">
                    <article className="pv-card pv-lift group flex h-full flex-col overflow-hidden">
                      <div className="overflow-hidden">
                        <img src={gallery[(i + 1) % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
                      </div>
                      <div className="flex flex-1 flex-col p-5 pv-md:p-6">
                        <span className="font-display text-xs font-bold tracking-[0.18em] text-primary">{String(i + 1).padStart(2, "0")}</span>
                        <h3 className="mt-2 font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{s}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{serviceText(i)}</p>
                      </div>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ol>
          ) : flow === "trust" ? (
            <ol className="grid gap-4 pv-sm:grid-cols-2">
              {copy.services.map((s, i) => (
                <li key={s} className={`h-full ${copy.services.length === 3 && i === 2 ? "pv-sm:col-span-2" : ""}`}>
                  <Reveal delay={i * 80} from="up" className="h-full">
                    <article className="pv-card pv-lift h-full p-5 pv-md:p-6">
                      <span className="pv-icon-tile h-10 w-10 font-display text-xs font-bold">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{s}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{serviceText(i)}</p>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ol>
          ) : (
            <ol className="border-t border-foreground/10">
              {copy.services.map((s, i) => (
                <li key={s} className="pv-list-row border-b border-foreground/10">
                  <Reveal delay={i * 80} from="up" className="py-6 pv-md:py-8">
                    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5">
                      <span className="pv-price font-display text-sm font-bold tracking-widest text-primary">{String(i + 1).padStart(2, "0")}</span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold tracking-tight pv-md:text-2xl">{s}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{serviceText(i)}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </>),
    horizontal: (<>
      <HorizontalServices embedded={embedded} theme={theme} title={`I servizi di ${data.n}`} items={copy.services.slice(0, 4).map((t, i) => ({ title: t, text: serviceText(i), src: gallery[(i + 1) % gallery.length]! }))} extra={[...perks, ...perks].slice(0, 6).map((t, i) => ({ title: t.title, text: t.text, src: gallery[(i + 3) % gallery.length]! }))} />
    </>),
    steps: (<>
      {ai?.steps && (
        <section aria-label="Come funziona" className="mx-auto max-w-6xl px-5 pt-16 pv-md:pt-28">
          <Eyebrow>Come funziona</Eyebrow>
          <ol className="mt-8 grid gap-4 pv-md:grid-cols-3">
            {ai.steps.map((s, i) => (
              <li key={s.title} className="h-full">
                <Reveal delay={i * 110} from="up" className="h-full">
                  <div className="pv-card pv-lift relative h-full overflow-hidden p-5 pv-md:p-7">
                    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary/70 to-accent" />
                    <span className="font-display text-xs font-bold tracking-[0.18em] text-primary">0{i + 1}</span>
                    <h3 className="mt-3 font-display text-xl font-semibold tracking-tight">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>),
    perks: (<>
      <section aria-label="Punti di forza" className="mx-auto max-w-6xl px-5 pb-4 pt-16 pv-md:pb-8 pv-md:pt-28">
        {plan?.titles?.perks && <Reveal className="mb-8"><SectionHead eyebrow={ttl("perks", 0, "")} title={ttl("perks", 1, "")} /></Reveal>}
        <ul className="grid grid-cols-1 gap-4 pv-sm:grid-cols-2 pv-lg:grid-cols-4">
          {perks.map((k, i) => (
            <li key={k.title} className="h-full">
              <Reveal delay={i * 80} from="up" className="h-full">
                <div className="pv-card pv-lift h-full p-5 pv-md:p-6">
                  <span className="pv-icon-tile h-10 w-10"><Check className="h-4 w-4" /></span>
                  <p className="mt-4 font-display text-base font-semibold tracking-tight pv-md:text-lg">{k.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{k.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
    </>),
    menu: (<>
      <section id="menu" className={`scroll-mt-28 mx-auto px-5 py-16 pv-md:py-28 ${design.id === "editorial" ? "pv-editorial-menu max-w-6xl" : "max-w-4xl"}`}>
        <Reveal>
          <SectionHead center eyebrow={extra.menuTitle} title={`Scopri ${extra.menuTitle.toLowerCase()} di ${data.n}`} text={ai ? "Prezzi indicativi: li confermiamo insieme." : "Esempio: il listino definitivo lo inseriamo insieme."} />
          {plan?.menuNote && <p className="mt-3 text-center text-xs text-muted-foreground">{plan.menuNote}</p>}
        </Reveal>
        <div className="mt-8 flex justify-start overflow-x-auto px-0.5 pb-1 pv-sm:justify-center [scrollbar-width:none]">
          <div className="pv-tabs inline-flex min-w-max items-center gap-1 rounded-full border border-foreground/10 p-1 shadow-sm">
            {tabs.map((t, i) => (
              <button key={t} onClick={() => setTab(i)} aria-pressed={tab === i}
                className={`pv-menu-tab rounded-full px-5 py-2.5 text-sm font-semibold tracking-tight transition duration-300 ${tab === i ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{t}</button>
            ))}
          </div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Plus className="h-3 w-3" /></span>
          Tocca per aggiungere alla richiesta di prenotazione
        </p>
        <div key={tab} className="mt-7 border-t border-foreground/10">
          {(extra.menu[tabs[tab] ?? ""] ?? []).map((it, i) => {
            const on = picked.includes(it.name);
            return design.id === "editorial" ? (
              <article key={it.name} className="pv-editorial-row pv-flip grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 border-b border-foreground/10 py-5 pv-sm:grid-cols-[8rem_1fr_auto] pv-sm:gap-6" style={{ animationDelay: `${i * 90}ms` }}>
                <img src={gallery[i % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="pv-editorial-row-img aspect-square h-[5.5rem] w-[5.5rem] rounded-[calc(var(--radius)*2)] object-cover pv-sm:h-32 pv-sm:w-32" />
                <div className="min-w-0"><p className="font-display text-lg font-semibold tracking-tight pv-sm:text-xl">{it.name}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{it.desc}</p></div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="pv-price font-display text-base font-semibold text-primary pv-sm:text-lg">{it.price}</span>
                  <button type="button" aria-pressed={on} aria-label={on ? `Rimuovi ${it.name} dalla prenotazione` : `Aggiungi ${it.name} alla prenotazione`} onClick={() => togglePick(it.name)} className={`pv-pick-btn ${on ? "pv-pick-btn-on" : ""}`}>{on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</button>
                </div>
              </article>
            ) : (
              <article key={it.name} className="pv-flip border-b border-foreground/10 py-5" style={{ animationDelay: `${i * 90}ms` }}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-3">
                      <p className="font-display text-lg font-semibold tracking-tight pv-md:text-xl">{it.name}</p>
                      <span aria-hidden="true" className="pv-dots" />
                      <span className="pv-price shrink-0 font-display text-base font-bold text-primary pv-md:text-lg">{it.price}</span>
                    </div>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{it.desc}</p>
                  </div>
                  <button type="button" aria-pressed={on} aria-label={on ? `Rimuovi ${it.name} dalla prenotazione` : `Aggiungi ${it.name} alla prenotazione`} onClick={() => togglePick(it.name)} className={`pv-pick-btn mt-0.5 ${on ? "pv-pick-btn-on" : ""}`}>{on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>),
    reviews: (<>
      <section id="recensioni" className="pv-band px-5 py-16 pv-md:py-32">
        <div className="mx-auto max-w-6xl">
          <Reveal><SectionHead eyebrow={proof.some((r) => r.r) ? "Recensioni" : "Perché sceglierci"} title={`Le ragioni per scegliere ${data.n}`} /></Reveal>
          <div className="mt-10 grid gap-4 pv-md:grid-cols-3">
            {proof.map((r, i) => (
              <Reveal key={i} delay={i * 90} from="up" className={`h-full ${i === 0 ? "pv-md:col-span-2" : ""}`}>
                <figure className={`pv-card pv-lift relative flex h-full flex-col overflow-hidden p-6 pv-md:p-8 ${i === 0 ? "pv-quote-feature" : ""}`}>
                  <Quote aria-hidden="true" className="pointer-events-none absolute -right-3 -top-4 h-24 w-24 text-primary/10" />
                  <div className="flex items-center justify-between gap-3">
                    {r.r ? <Stars r={r.r} /> : <span className="pv-icon-tile h-9 w-9"><Quote className="h-4 w-4" /></span>}
                    <span className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{r.r ? "Recensione" : r.real ? "Dato pubblico" : "Esempio"}</span>
                  </div>
                  <blockquote className={`pv-review-quote relative mt-5 whitespace-pre-line leading-relaxed text-foreground/85 ${i === 0 ? "text-base pv-md:text-xl" : "text-sm pv-md:text-[0.95rem]"} line-clamp-6`}>{r.text}</blockquote>
                  <figcaption className="mt-auto flex items-center gap-3 pt-6">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 font-display text-sm font-bold text-primary">{r.title.trim().charAt(0).toUpperCase() || "★"}</span>
                    <span className="min-w-0 truncate font-display text-sm font-semibold">{r.title}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>),
    mosaic: (<>
      <section aria-label="Galleria" id={galleryId === "mosaic" ? "studio" : undefined} className="scroll-mt-28 mx-auto max-w-6xl px-5 py-16 pv-md:py-28">
        <Reveal className="mb-10"><SectionHead center eyebrow={ttl("mosaic", 0, "Galleria")} title={ttl("mosaic", 1, "Uno sguardo da vicino")} text="Tocca una foto per ingrandirla." /></Reveal>
        <Mosaic photos={gallery} onOpen={(i) => openLightbox(gallery, i, data.n)} />
      </section>
    </>),
    hours: (<>
      {data.h?.length ? (
        <section id="orari" className="scroll-mt-28 mx-auto max-w-3xl px-5 py-16 pv-md:py-28">
          <Reveal><SectionHead center eyebrow="Orari" title="Quando trovarci" /></Reveal>
          {week.length > 0 && selectedDay && weekKnown ? (
            <Reveal from="up" delay={80}>
              <div className="pv-card mt-10 overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-foreground/10 bg-primary/[0.035] px-4 py-3.5 pv-sm:px-6">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={`pv-live-dot ${live?.open ? "pv-live-open" : "pv-live-closed"}`} />
                    <span className="min-w-0 text-sm font-semibold leading-snug" aria-live="polite">{live ? live.label : "Orari della settimana"}</span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-foreground/10 bg-background px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground pv-sm:inline-flex"><CalendarDays className="h-3 w-3" />Settimana</span>
                </div>
                <div className="grid grid-cols-7 gap-1 px-2 pb-1 pt-3.5 pv-sm:gap-2 pv-sm:px-6" role="tablist" aria-label="Giorni della settimana">
                  {week.map((d, i) => (
                    <button key={d.offset} type="button" role="tab" aria-selected={i === hoursSel} aria-label={`${i === 0 ? "Oggi" : d.short} ${d.num} ${d.month}: ${d.hours}`} onClick={() => setHoursSel(i)}
                      className={`pv-day-chip flex min-w-0 flex-col items-center gap-1 rounded-xl border px-0.5 pb-2 pt-2 pv-sm:rounded-2xl pv-sm:px-1 pv-sm:pb-2.5 ${i === hoursSel ? "pv-day-chip-on" : ""}`}>
                      <span className="text-[0.58rem] font-semibold uppercase tracking-normal pv-sm:text-[0.6rem] pv-sm:tracking-[0.1em]">{i === 0 ? "Oggi" : d.short}</span>
                      <span className="font-display text-base font-bold leading-none pv-sm:text-lg">{d.num}</span>
                      <span className={`h-1.5 w-1.5 rounded-full ${d.closed ? "bg-muted-foreground/35" : i === hoursSel ? "bg-primary-foreground" : "bg-success"}`} />
                    </button>
                  ))}
                </div>
                <div className="px-4 pb-5 pt-4 pv-sm:px-6">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{selectedDay.short} {selectedDay.num} {selectedDay.month}</p>
                      <p className={`mt-1 font-display text-xl font-semibold tracking-tight pv-sm:text-2xl ${selectedDay.closed ? "text-muted-foreground" : ""}`}>{selectedDay.hours}</p>
                    </div>
                    {selectedDay.offset === 0 && live && !selectedDay.closed && (
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${live.open ? "bg-success/15 text-success" : "bg-warning/20 text-foreground"}`}>{live.open ? "Aperto ora" : "Chiuso ora"}</span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-col gap-2 pv-sm:flex-row">
                    <Button className="pv-cta min-w-0 flex-1 shadow-glow" onClick={() => openWizard(picked, hoursBookDay)}><CalendarDays />{selectedDay.closed ? "Prenota un altro giorno" : "Prenota per questo giorno"}</Button>
                    {tel ? <Button asChild variant="outline" className="pv-cta shrink-0"><a href={`tel:${tel}`}><Phone />Chiama</a></Button> : wa ? <Button asChild variant="secondary" className="pv-cta shrink-0"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button> : null}
                  </div>
                </div>
              </div>
            </Reveal>
          ) : (
            <div className="pv-card mt-10 overflow-hidden">
              {data.h.map((line, i) => {
                const isToday = !!today && line.toLowerCase().startsWith(today);
                const colonIdx = line.indexOf(":");
                const day = colonIdx >= 0 ? line.slice(0, colonIdx).trim() : line;
                const value = colonIdx >= 0 ? line.slice(colonIdx + 1).trim() : "";
                return (
                  <Reveal key={line} from={i % 2 ? "right" : "left"} delay={i * 60}>
                    <div className={`flex items-center justify-between gap-4 px-5 py-4 pv-md:px-7 ${i < data.h!.length - 1 ? "border-b border-foreground/10" : ""} ${isToday ? "bg-primary/[0.06]" : ""}`}>
                      <span className={`flex items-center gap-2 text-sm capitalize pv-md:text-base ${isToday ? "font-semibold text-primary" : ""}`}>{day}{isToday && <span className="rounded-full bg-primary px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-primary-foreground">Oggi</span>}</span>
                      {value && <span className="pv-price text-sm font-medium tabular-nums pv-md:text-base">{value}</span>}
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </>),
    faq: (<>
      <section className="mx-auto max-w-3xl px-5 py-16 pv-md:py-28">
        <Reveal><SectionHead center eyebrow="Domande frequenti" title="Hai qualche dubbio?" /></Reveal>
        <div className="mt-9 grid gap-3">
          {faqs.map(([q, a], i) => (
            <Reveal key={q} delay={i * 70}>
              <div className={`pv-card overflow-hidden transition-colors ${faq === i ? "border-primary/25" : ""}`}>
                <button onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i} className="w-full px-5 py-4 text-left">
                  <span className="flex items-start justify-between gap-4">
                    <span className="flex items-start gap-3">
                      <span className="mt-0.5 shrink-0 font-sans text-[0.65rem] font-bold tabular-nums tracking-wider text-primary">{String(i + 1).padStart(2, "0")}</span>
                      <span className="font-display text-base font-semibold leading-snug tracking-tight pv-md:text-lg">{q}</span>
                    </span>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-foreground/10 bg-background/60 transition-transform duration-500 ${faq === i ? "rotate-180 border-primary/30 text-primary" : ""}`}><ChevronDown className="h-4 w-4" /></span>
                  </span>
                  <span className={`grid transition-all duration-500 ${faq === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <span className="overflow-hidden"><span className="block pl-7 pt-3 text-sm leading-relaxed text-muted-foreground pv-md:text-[0.95rem]">{a}</span></span>
                  </span>
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </>),
    contacts: (<>
      <section id="contatti" className="pv-band scroll-mt-28 px-5 py-16 pv-md:py-32">
        <div className="mx-auto grid max-w-6xl gap-10 pv-md:grid-cols-[1.05fr_0.95fr] pv-md:gap-12">
          <Reveal from="left">
            <SectionHead eyebrow={ttl("contacts", 0, "Contatti")} title={ttl("contacts", 1, `${sector.callFirst ? "Chiama" : "Vieni da"} {n}`)} />
            <div className="mt-7 grid gap-3">
              <div className="pv-card flex items-start gap-3 p-4">
                <span className="pv-icon-tile h-10 w-10"><MapPin className="h-4 w-4" /></span>
                <div className="min-w-0"><p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Indirizzo</p><p className="mt-0.5 text-sm font-semibold leading-snug">{data.a}</p></div>
              </div>
              {tel && (
                <a href={`tel:${tel}`} className="pv-card pv-lift flex items-center gap-3 p-4">
                  <span className="pv-icon-tile h-10 w-10"><Phone className="h-4 w-4" /></span>
                  <div className="min-w-0"><p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Telefono</p><p className="mt-0.5 text-sm font-semibold">{data.p}</p></div>
                </a>
              )}
              {todayHours && (
                <div className="pv-card flex items-start gap-3 p-4">
                  <span className="pv-icon-tile h-10 w-10"><Clock className="h-4 w-4" /></span>
                  <div className="min-w-0"><p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Oggi</p><p className="mt-0.5 text-sm font-semibold leading-snug">{todayHours}</p></div>
                </div>
              )}
              {(data.ig || data.fb) && (
                <div className="flex gap-2.5 pt-1">
                  {data.ig && <a href={data.ig} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-11 w-11 place-items-center rounded-full border border-foreground/10 bg-card text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:text-primary"><Instagram className="h-5 w-5" /></a>}
                  {data.fb && <a href={data.fb} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-11 w-11 place-items-center rounded-full border border-foreground/10 bg-card text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:text-primary"><Facebook className="h-5 w-5" /></a>}
                </div>
              )}
            </div>
            {wa && (
              <form className="pv-card mt-5 grid gap-3.5 p-5 pv-md:p-6" onSubmit={(e) => { e.preventDefault(); window.open(`${wa}?text=${encodeURIComponent(reqText)}`, "_blank", "noopener"); }}>
                <div>
                  <p className="font-display text-lg font-semibold tracking-tight">Richiesta rapida</p>
                  <p className="mt-1 text-sm text-muted-foreground">Scrivi due righe: ti rispondiamo su WhatsApp.</p>
                </div>
                <input required value={req.name} onChange={(e) => setReq({ ...req, name: e.target.value })} placeholder="Il tuo nome" aria-label="Il tuo nome" className={fieldClass} />
                <input value={req.when} onChange={(e) => setReq({ ...req, when: e.target.value })} placeholder={theme === "food" ? "Quando? es. sabato sera, 4 persone" : "Quando ti farebbe comodo?"} aria-label="Quando" className={fieldClass} />
                <textarea value={req.msg} onChange={(e) => setReq({ ...req, msg: e.target.value })} rows={2} placeholder="Scrivi la tua richiesta" aria-label="Messaggio" className={`${fieldClass} h-auto min-h-20 resize-none py-2.5`} />
                <Button type="submit" variant="whatsapp" className="pv-cta pv-shine w-full"><Send />Invia su WhatsApp</Button>
                {plan?.formHint && <p className="text-xs text-muted-foreground">{plan.formHint}</p>}
              </form>
            )}
          </Reveal>
          <Reveal from="right" delay={150} className="h-full">
            <div className="pv-card flex h-full min-h-[24rem] flex-col gap-2 p-2">
              <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1.5">
                <p className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-snug tracking-tight"><span className="pv-icon-tile h-8 w-8"><MapPin className="h-4 w-4" /></span><span className="min-w-0">{data.a}</span></p>
                <a href={directions} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/10 bg-background px-3.5 py-2 text-xs font-semibold transition hover:border-primary hover:text-primary"><Navigation className="h-3.5 w-3.5" />Indicazioni</a>
              </div>
              <div className="relative min-h-[19rem] flex-1 overflow-hidden rounded-[calc(var(--radius)*1.1)] bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_62%),linear-gradient(135deg,var(--muted),var(--background))]">
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
                  <span className="flex flex-col items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"><MapPin className="h-6 w-6 text-primary" />{town}</span>
                </span>
                <iframe title="Mappa" src={mapSrc} className="absolute inset-0 h-full w-full border-0" loading="lazy" />
              </div>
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
    <div ref={(node) => { rootRef.current = node; if (embedded) scrollContainer.current = node?.parentElement ?? null; }} className={`pv-glass-bg pv-design-${design.id} pv-font-${design.font} pv-smooth overflow-x-clip bg-background pb-[calc(8.5rem+env(safe-area-inset-bottom))] text-foreground pv-md:pb-0 ${responsiveClasses} ${embedded ? "studio-preview relative min-h-full" : "min-h-screen"}`} style={design.palette as CSSProperties}
>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0"><FloatingField theme={theme} p={pageProgress} tone="text-primary/10" glow={false} /></div>
      <div aria-hidden className="pv-grain pointer-events-none fixed inset-0 z-[1] opacity-[0.05] mix-blend-multiply" />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-1">
        <motion.div className="h-full origin-left bg-gradient-to-r from-primary to-accent" style={{ scaleX: pageProgress }} />
      </div>
      <header className={`pv-header fixed inset-x-0 top-0 z-30 px-3 pt-3 text-foreground pv-md:px-6 pv-md:pt-4 ${design.id === "editorial" ? "pv-editorial-header" : ""}`}>
        <div className={`pv-header-bar mx-auto flex max-w-6xl items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 transition-all duration-500 pv-md:gap-3 pv-md:px-4 pv-md:py-2.5 ${scrolled ? "border-foreground/10 bg-background/90 backdrop-blur-xl" : "border-foreground/10 bg-background/75 backdrop-blur-md"}`}>
          <button onClick={() => jump()} className="min-w-0 text-left font-display">
            <span className="block truncate text-[0.98rem] font-semibold leading-tight tracking-tight pv-md:text-lg">{data.n}</span>
            <span className="block truncate font-sans text-[0.58rem] font-semibold uppercase tracking-[0.15em] text-muted-foreground">{data.c} · {town}</span>
          </button>
          <div className="flex shrink-0 items-center gap-1.5 pv-md:gap-2">
            {design.id !== "editorial" && <Button size="sm" className="pv-cta !px-3.5 text-xs shadow-sm pv-sm:!px-5 pv-sm:text-sm" onClick={book}><CalendarDays className="hidden pv-sm:block" />Prenota</Button>}
            {design.id !== "editorial" && tel && <Button asChild size="sm" variant="secondary" className="pv-cta hidden pv-sm:inline-flex"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>}
            <button aria-label="Apri menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="pv-nav-icon grid h-11 w-11 place-items-center rounded-full border border-foreground/10 bg-background/70 text-foreground transition hover:border-primary hover:text-primary"><Menu className="h-5 w-5" /></button>
          </div>
        </div>
      </header>

      {/* MENU A TRE LINEE */}
      <div role="dialog" aria-label="Menu" aria-hidden={!menuOpen} className={`fixed inset-0 z-[55] transition-[visibility] duration-500 ${menuOpen ? "visible" : "invisible"}`}>
        <div onClick={() => setMenuOpen(false)} className={`absolute inset-0 bg-preview-shade/60 transition-opacity duration-500 ${menuOpen ? "opacity-100" : "opacity-0"}`} />
        <nav className={`absolute inset-y-0 right-0 flex w-[min(25rem,90cqw)] flex-col overflow-hidden bg-background p-5 shadow-glow transition-transform duration-500 ease-[cubic-bezier(.77,0,.18,1)] pv-md:p-6 ${menuOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0"><span className="block truncate font-display text-lg font-bold tracking-tight">{data.n}</span><span className="block truncate text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{data.c} · {town}</span></div>
            <button aria-label="Chiudi menu" onClick={() => setMenuOpen(false)} className="pv-nav-icon grid h-11 w-11 shrink-0 place-items-center rounded-full border border-foreground/10 bg-background"><X className="h-5 w-5" /></button>
          </div>
          <p className="relative mt-7 px-3 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Esplora</p>
          <ul className="relative mt-2 grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto">
            {links.map(([l, fn], i) => (
              <li key={`${i}-${l}`} className={`transition-all duration-500 ${menuOpen ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"}`} style={{ transitionDelay: menuOpen ? `${80 + i * 35}ms` : "0ms" }}>
                <button onClick={fn} className="group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left font-display text-xl font-semibold tracking-tight transition hover:bg-muted hover:text-primary pv-md:text-2xl">
                  <span className="flex min-w-0 items-baseline gap-3"><span className="shrink-0 font-sans text-[0.62rem] font-bold tabular-nums tracking-wider text-muted-foreground/70">{String(i + 1).padStart(2, "0")}</span><span className="truncate">{l}</span></span>
                  <ChevronRight className="h-5 w-5 shrink-0 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
                </button>
              </li>
            ))}
          </ul>
          <div className="relative mt-4 grid gap-2 border-t border-foreground/10 pt-4">
            {wa && <Button asChild variant="whatsapp" className="pv-cta w-full"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
            {tel && <Button asChild variant="secondary" className="pv-cta w-full"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button>}
          </div>
        </nav>
      </div>

      {/* TRANSIZIONE TRA PAGINE */}
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-50 grid place-items-center bg-primary text-primary-foreground transition-transform duration-500 ease-[cubic-bezier(.77,0,.18,1)] ${curtain ? "translate-y-0" : "-translate-y-full"}`}>
        <span className={`font-display text-3xl font-bold transition-all duration-500 ${curtain ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>{data.n}</span>
      </div>


      {page === "storia" ? (
        <div key="storia" className="pv-page-in relative z-10">
          <section className="relative isolate flex min-h-[76vh] items-end overflow-hidden px-5 pb-20 pt-36 text-preview-hero">
            <img src={gallery[1 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="pv-media-overlay absolute inset-0 -z-10" />
            <div className="pv-media-copy mx-auto w-full max-w-5xl">
              <Eyebrow light>La nostra storia</Eyebrow>
              <h1 className="pv-hero-split-title mt-4 font-display text-5xl font-bold pv-md:text-7xl"><SplitTitle text={data.n} /></h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed opacity-90">{summary ?? extra.story}</p>
            </div>
          </section>
          <section className="mx-auto max-w-4xl px-6 py-16 pv-md:px-5 pv-md:py-28">
            <div className="relative ml-2 border-l border-primary/25 pl-8">
              {story.map(([title, text], i) => (
                <div key={`${i}-${title}`} className="relative mb-14 last:mb-0">
                  <span className="absolute -left-[42.5px] top-0.5 grid h-5 w-5 place-items-center rounded-full bg-primary shadow-glow ring-4 ring-background"><span className="h-2 w-2 rounded-full bg-primary-foreground" /></span>
                  <Reveal from="up" delay={i * 90}>
                    <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-primary">Capitolo {i + 1}</p>
                    <h3 className="mt-5 font-display text-2xl font-bold tracking-tight pv-md:text-3xl">{title}</h3>
                    <p className="mt-2 leading-relaxed text-muted-foreground">{text.replace("{city}", data.t || "città")}</p>
                    {gallery[i + 2] && <Tilt max={8} className="mt-5 overflow-hidden rounded-[1.25rem] border border-foreground/5 shadow-card"><img src={gallery[i + 2]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-56 w-full object-cover pv-md:h-72" /></Tilt>}
                  </Reveal>
                </div>
              ))}
            </div>
            <p className="mt-10 text-center text-xs text-muted-foreground">{ai ? "Testo in bozza: confermiamo insieme ogni dettaglio." : "Testo di esempio: la storia vera la scriviamo insieme a te."}</p>
            <div className="mt-8 text-center"><Button size="lg" className="pv-cta shadow-glow" onClick={() => go("menu")}>{/^(il|la|i|le|gli|lo|l['’])\s+/i.test(extra.menuTitle.trim()) ? `Scopri ${extra.menuTitle.toLowerCase()} →` : `Scopri: ${extra.menuTitle} →`}</Button></div>
          </section>
        </div>
      ) : page === "menu" ? (
        <div key="menu" className="pv-page-in relative z-10">
          <section className="pv-media-copy relative isolate flex min-h-[62vh] flex-col justify-end overflow-hidden px-5 pb-16 pt-36 text-center text-preview-hero">
            <img src={gallery[2 % gallery.length]} alt="" referrerPolicy="no-referrer" className="pv-kenburns absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="pv-media-overlay absolute inset-0 -z-10" />
            <Eyebrow light center>{extra.menuTitle}</Eyebrow>
            <h1 className="pv-hero-split-title mt-4 font-display text-5xl font-bold pv-md:text-7xl"><SplitTitle text={extra.menuTitle} /></h1>
            <div className="mt-8 flex flex-wrap justify-center gap-2">{tabs.map((t, ti) => <button key={`${ti}-${t}`} type="button" onClick={() => document.getElementById(`m-${ti}`)?.scrollIntoView({ behavior: "smooth" })} className="pv-menu-tab flex items-center rounded-full border border-white/25 bg-preview-shade/35 px-4 py-1.5 text-sm font-medium text-preview-hero backdrop-blur-md transition hover:border-white/50 hover:bg-preview-shade/55">{t}</button>)}</div>
          </section>
          <div className="mx-auto max-w-4xl px-5 py-16 pv-md:py-24">
            {tabs.map((t, ti) => (
              <section key={`${ti}-${t}`} id={`m-${ti}`} className="mb-16 scroll-mt-28">
                <Reveal from="left"><h2 className="flex items-center gap-4 font-display text-2xl font-bold tracking-tight pv-md:text-4xl">{t}<span className="h-px flex-1 bg-gradient-to-r from-primary to-transparent" /></h2></Reveal>
                <div className="mt-6 grid gap-4 pv-md:grid-cols-2">
                  {(extra.menu[t] ?? []).map((it, i) => {
                    const on = picked.includes(it.name);
                    return (
                      <Reveal key={`${ti}-${i}-${it.name}`} from="zoom" delay={i * 110} className="h-full">
                        <Tilt max={10} className="h-full"><div className="pv-card pv-lift group flex h-full gap-4 p-3.5">
                          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[1.1rem]"><img src={gallery[(ti + i) % gallery.length]} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" /></div>
                          <div className="flex min-w-0 flex-1 flex-col py-0.5">
                            <div className="flex items-start justify-between gap-2"><p className="min-w-0 font-display font-semibold leading-snug">{it.name}</p><span className="pv-price shrink-0 rounded-full bg-primary/10 px-2.5 py-1 font-display text-xs font-bold text-primary">{it.price}</span></div>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{it.desc}</p>
                            <div className="mt-auto pt-3">
                              <button type="button" aria-pressed={on} aria-label={on ? `Rimuovi ${it.name} dalla prenotazione` : `Aggiungi ${it.name} alla prenotazione`} onClick={() => togglePick(it.name)} className={`pv-add-pill ${on ? "pv-add-pill-on" : ""}`}>{on ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}{on ? "Aggiunto" : "Aggiungi"}</button>
                            </div>
                          </div>
                        </div></Tilt>
                      </Reveal>
                    );
                  })}
                </div>
              </section>
            ))}
            <p className="text-center text-xs text-muted-foreground">{ai ? "Prezzi indicativi: li confermiamo insieme." : "Voci e prezzi di esempio: il listino vero lo inseriamo insieme."}</p>
          </div>
        </div>
      ) : (<div key="home" className="pv-page-in">
      {/* HERO: video a schermo intero con zoom e dissolvenza allo scroll */}
      {design.hero === "editorial" ? (
        <EditorialHero name={data.n} label={`${data.c} · ${data.t}`} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <p className="pv-drop max-w-xl text-base leading-relaxed text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </EditorialHero>
      ) : design.hero === "poster" ? (
        <PillHero name={data.n} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <span className="pv-hero-chip pv-drop">{data.c} · {data.t}</span>
          <p className="pv-drop mt-5 max-w-xl text-base leading-relaxed text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </PillHero>
      ) : design.hero === "split" ? (
        <SplitHero name={data.n} label={`${data.c} · ${data.t}`} video={heroVideo} poster={heroPoster} embedded={embedded}>
          <p className="pv-drop max-w-xl text-base leading-relaxed text-white/90 pv-md:text-xl">{heroText}</p>
          {heroBadges}{heroActions}
        </SplitHero>
      ) : (
      <VideoHero video={heroVideo} poster={heroPoster} embedded={embedded}>
        <span className="pv-hero-chip pv-drop">{data.c} · {data.t}</span>
        <h1 className="pv-hero-split-title pv-drop mt-5 max-w-4xl font-display text-[2.6rem] font-bold leading-[0.95] tracking-[-0.035em] text-white pv-sm:text-6xl pv-md:text-8xl"><SplitTitle text={data.n} /></h1>
        <p className="pv-drop mt-5 max-w-xl text-base leading-relaxed text-preview-hero/90 pv-md:text-xl">{heroText}</p>
        {heroBadges}{heroActions}
        {!embedded && <button type="button" onClick={() => (document.getElementById("storia") ?? document.querySelector(".pv-sheet section"))?.scrollIntoView({ behavior: "smooth" })} className="mt-8 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/85 backdrop-blur-md transition hover:bg-white/15" aria-label="Scorri ai contenuti">Scopri <ChevronDown className="h-4 w-4" /></button>}
      </VideoHero>
      )}

      {/* Il contenuto scorre sopra il video */}
      <div className="pv-sheet pv-content-overlap relative z-10 -mt-12 overflow-clip rounded-t-[2.25rem] pv-md:-mt-14 pv-md:rounded-t-[3rem]">

      {/* BARRA RAPIDA */}
      <nav aria-label="Azioni rapide" className="border-b border-foreground/5 bg-card/60">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3.5 text-sm [scrollbar-width:none] pv-md:justify-center pv-md:px-5 [&::-webkit-scrollbar]:hidden">
          <button onClick={() => { const el = document.getElementById("menu"); if (el) el.scrollIntoView({ behavior: "smooth" }); else go("menu"); }} className="pv-quick-action inline-flex shrink-0 items-center gap-2 rounded-full border border-foreground/10 bg-background/70 px-4 py-2 font-semibold tracking-tight shadow-sm transition hover:border-primary hover:bg-primary hover:text-primary-foreground">{extra.menuTitle}</button>
          {tel && <a href={`tel:${tel}`} className="pv-quick-action flex shrink-0 items-center gap-2 rounded-full border border-foreground/10 bg-background/70 px-4 py-2 font-semibold tracking-tight shadow-sm transition hover:border-primary hover:bg-primary hover:text-primary-foreground"><Phone className="h-4 w-4" />Chiama</a>}
          <a href={directions} target="_blank" rel="noreferrer" className="pv-quick-action flex shrink-0 items-center gap-2 rounded-full border border-foreground/10 bg-background/70 px-4 py-2 font-semibold tracking-tight shadow-sm transition hover:border-primary hover:bg-primary hover:text-primary-foreground"><Navigation className="h-4 w-4" />Indicazioni</a>
          <button onClick={() => (document.getElementById("orari") ?? document.getElementById("contatti"))?.scrollIntoView({ behavior: "smooth" })} className="pv-quick-action flex shrink-0 items-center gap-2 rounded-full border border-foreground/10 bg-background/70 px-4 py-2 font-semibold tracking-tight shadow-sm transition hover:border-primary hover:bg-primary hover:text-primary-foreground"><Clock className="h-4 w-4" />Orari e contatti</button>
        </div>
      </nav>

      {/* TRUST BAR */}
      <section aria-label="In sintesi" className="border-b border-foreground/5 bg-card/70">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border pv-md:grid-cols-4">
          {([
            [data.v > 0 ? Star : Sparkles, data.v > 0 ? `${data.r.toFixed(1)} / 5` : "Nuovo online", data.v > 0 ? `${data.v} recensioni pubbliche` : "Voto non ancora disponibile"],
            [MapPin, data.c, `a ${town}`],
            [Clock, todayHours ? "Orari pubblicati" : "Su appuntamento", todayHours ?? "Chiama per conferma"],
            [Phone, tel ? "Risposta diretta" : "Scrivici", data.p ?? "Dal modulo contatti"],
          ] as [LucideIcon, string, string][]).map(([Icon, k, v]) => (
            <div key={k} className="flex items-start gap-3 bg-card px-4 py-6 pv-md:px-8 pv-md:py-8">
              <span className="pv-icon-tile h-10 w-10"><Icon className="h-4 w-4" /></span>
              <div className="min-w-0"><dt className="font-display text-base font-semibold leading-tight tracking-tight pv-md:text-lg">{k}</dt><dd className="pv-trust-dd mt-1 text-xs leading-snug tabular-nums text-muted-foreground pv-md:text-sm">{v}</dd></div>
            </div>
          ))}
        </dl>
      </section>

      {sector.callFirst && tel && (
        <section aria-label="Chiamata rapida" className="relative overflow-hidden border-b border-primary/20 bg-primary text-primary-foreground">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 pv-sm:flex-row pv-sm:items-center pv-sm:justify-between">
            <p className="font-display text-lg font-semibold tracking-tight pv-md:text-xl">Hai un guasto adesso? Chiamaci e spiegaci il problema.</p>
            <Button asChild size="lg" variant="secondary" className="pv-cta shrink-0 shadow-card"><a href={`tel:${tel}`}><Phone />{data.p}</a></Button>
          </div>
        </section>
      )}

      {order.map((k) => typeof k === "string" ? <Fragment key={k}>{blocks[k]}</Fragment> : <Fragment key={k.id}>{info(k)}</Fragment>)}

      </div>
      </div>)}

      {/* CTA */}
      <section className="px-4 pb-6 pt-14 pv-md:px-6 pv-md:pb-10 pv-md:pt-24">
        <Reveal className="pv-cta-panel relative isolate mx-auto max-w-6xl overflow-hidden rounded-[calc(var(--radius)*1.8)] bg-preview-shade text-preview-hero shadow-[var(--pv-elev-lg)]">
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <AlwaysOnVideo src={MOOD_VIDEOS[theme]} poster={gallery[gallery.length - 1]!} lazy />
            <div className="pv-editorial-overlay absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-preview-shade/70 via-transparent to-transparent" />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
          <div className="grid gap-8 p-7 pv-sm:p-10 pv-md:grid-cols-[1.15fr_0.85fr] pv-md:items-end pv-md:p-14">
            <div className="min-w-0">
              <p className="pv-hero-chip">{data.c} · {town}</p>
              <h2 className="mt-5 max-w-xl text-balance font-display text-[2.1rem] font-semibold leading-[1.02] tracking-[-0.035em] text-white pv-md:text-6xl">{copy.cta}</h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80 pv-md:text-base">Scrivici o chiamaci: ti rispondiamo subito per orari, indicazioni e disponibilità.</p>
            </div>
            <div className="flex flex-col gap-3">
              {wa && <Button asChild size="lg" variant="whatsapp" className="pv-cta w-full shadow-glow"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />Scrivici su WhatsApp</a></Button>}
              {tel && <Button asChild size="lg" variant="outline" className="pv-cta pv-hero-ghost w-full"><a href={`tel:${tel}`}><Phone />Chiama ora · {data.p}</a></Button>}
              {!wa && !tel && <Button size="lg" className="pv-cta w-full shadow-glow" onClick={book}><CalendarDays />{copy.cta}</Button>}
            </div>
          </div>
          <div className="relative flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 px-7 py-4 text-xs font-medium text-white/75 pv-sm:px-10 pv-md:px-14">
            {data.v > 0 && <span className="inline-flex items-center gap-2"><Stars r={data.r} /><span className="font-semibold text-white">{data.r.toFixed(1)}</span> · {data.v} recensioni</span>}
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" />{data.a}</span>
          </div>
        </Reveal>
      </section>
      {/* DEMO ACTIVATION CONTROL */}
      <PreviewActivation name={data.n} />
      {/* END DEMO ACTIVATION CONTROL */}
      <footer className="relative z-10 px-14 py-8 text-center text-xs text-muted-foreground pv-md:px-6">© {data.n} · {data.t}
        {!photos && data.sx && (data.sx.photos.length > 0 || data.sx.video) && (
          <span className="mt-2 block">Foto e video da <a href="https://pixabay.com" target="_blank" rel="noreferrer" className="underline underline-offset-2">Pixabay</a>{" — "}
            {Array.from(new Map([...(data.sx.video ? [data.sx.video] : []), ...data.sx.photos].map((m) => [m.by, m])).values()).slice(0, 6).map((m, i) => (
              <span key={m.by}>{i ? ", " : ""}<a href={m.url} target="_blank" rel="noreferrer" className="hover:underline">{m.by}</a></span>
            ))}</span>
        )}
      </footer>


      {/* PRENOTAZIONE (Cal.com) */}
      {bookOpen && (
        <div role="dialog" aria-modal="true" aria-label="Prenota" className="pv-fade-in fixed inset-0 z-[60] grid place-items-center bg-preview-shade/60 p-4 backdrop-blur-sm" onClick={() => setBookOpen(false)}>
          <div className="pv-sheet-up pv-glass relative w-full max-w-3xl overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="Chiudi" onClick={() => setBookOpen(false)} className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-background/85 shadow-sm"><X className="h-4 w-4" /></button>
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
      <div className={`pv-chat-launcher fixed bottom-[5.5rem] right-3 z-40 flex flex-col items-end gap-3 pv-md:bottom-6 pv-md:right-6 ${picked.length > 0 ? "pv-chat-raised" : ""}`}>
        {chatOpen && (
          <div role="dialog" aria-label="Assistente" className="pv-glass pv-chat-panel flex h-[28rem] w-[min(22rem,calc(100cqw_-_1.5rem))] flex-col overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between gap-2 bg-primary px-3.5 py-3 text-primary-foreground">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15"><Bot className="h-4 w-4" /><span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-primary bg-success" /></span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold leading-tight">Assistente di {data.n}</span><span className="block text-[0.62rem] font-semibold uppercase tracking-[0.12em] opacity-80">Risponde subito</span></span>
              </span>
              <button type="button" aria-label="Chiudi chat" onClick={() => setChatOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"><X className="h-4 w-4" /></button>
            </div>
            {bot ? <iframe title="Chat" src={bot} className="flex-1 border-0 bg-background" /> : (<>
              <div ref={chatScrollRef} className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-background/50 p-3 text-sm">
                <div className="flex items-end gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Bot className="h-3.5 w-3.5" /></span>
                  <p className="max-w-[82%] rounded-2xl rounded-bl-md border border-foreground/5 bg-card px-3.5 py-2.5 leading-relaxed shadow-sm">Ciao! Chiedimi orari, indirizzo o come prenotare.</p>
                </div>
                {chat.map((m, i) => m.me ? (
                  <p key={i} className="ml-auto w-fit max-w-[82%] whitespace-pre-line rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 leading-relaxed text-primary-foreground shadow-sm">{m.t}</p>
                ) : (
                  <div key={i} className="flex items-end gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Bot className="h-3.5 w-3.5" /></span>
                    <p className="max-w-[82%] whitespace-pre-line rounded-2xl rounded-bl-md border border-foreground/5 bg-card px-3.5 py-2.5 leading-relaxed shadow-sm">{m.t}</p>
                  </div>
                ))}
                {chatBusy && (
                  <div className="flex items-end gap-2" aria-label="L’assistente sta scrivendo">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Bot className="h-3.5 w-3.5" /></span>
                    <span className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-foreground/5 bg-card px-4 py-3.5 shadow-sm"><span className="pv-typing-dot" /><span className="pv-typing-dot" /><span className="pv-typing-dot" /></span>
                  </div>
                )}
              </div>
              <div className="flex gap-1.5 overflow-x-auto border-t border-foreground/10 bg-background/80 px-2.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button type="button" onClick={() => openWizard(picked)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"><CalendarDays className="h-3.5 w-3.5" />Prenota</button>
                {QUICK_CHAT.map((q) => <button key={q} type="button" disabled={chatBusy} onClick={() => send(q)} className="inline-flex h-9 shrink-0 items-center rounded-full border border-foreground/10 bg-card px-3.5 text-xs font-medium transition hover:border-primary hover:text-primary disabled:opacity-50">{q}</button>)}
              </div>
              <form className="flex items-center gap-2 border-t border-foreground/10 bg-background p-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <input aria-label="Messaggio" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Scrivi una domanda…" className="h-11 min-w-0 flex-1 rounded-full border border-foreground/10 bg-background px-4 text-sm outline-hidden transition placeholder:text-muted-foreground/75 focus:border-primary focus:ring-2 focus:ring-primary/25" />
                <Button type="submit" size="icon" aria-label="Invia" disabled={chatBusy || !ask.trim()} className="h-11 w-11 shrink-0 rounded-full"><Send /></Button>
              </form>
            </>)}
          </div>
        )}
        {!chatOpen && !chatSeen && picked.length === 0 && (
          <button type="button" onClick={() => { setChatSeen(true); setChatOpen(true); }} className="pv-greet absolute right-full top-1/2 mr-2.5 inline-flex -translate-y-1/2 items-center whitespace-nowrap rounded-full border border-foreground/10 bg-background/95 px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-card backdrop-blur-md transition hover:border-primary hover:text-primary">Serve aiuto? Scrivici</button>
        )}
        <button type="button" aria-label="Apri chat" aria-expanded={chatOpen} onClick={() => { setChatOpen((o) => !o); setChatSeen(true); }} className="pv-pulse relative grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition hover:scale-110 pv-md:h-14 pv-md:w-14">
          {chatOpen ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
          {!chatOpen && !chatSeen && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-accent" />}
        </button>
      </div>

      {/* SELEZIONE MENU */}
      {picked.length > 0 && (
        <div className="pv-tray-wrap fixed inset-x-0 bottom-6 z-30 flex justify-center px-3 pv-md:pr-24">
          <div className="pv-tray pv-tray-in flex w-full max-w-md items-center gap-2.5 rounded-2xl border border-foreground/10 bg-background/95 py-2 pl-2.5 pr-2 shadow-[var(--pv-elev-lg)] backdrop-blur-xl">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground shadow-glow" aria-hidden="true">{picked.length}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight">{picked.length === 1 ? picked[0] : `${picked.length} voci selezionate`}</p>
              <p className="truncate text-xs text-muted-foreground">{picked.length === 1 ? "Pronta da inviare" : picked.join(" · ")}</p>
            </div>
            <button type="button" aria-label="Svuota selezione" onClick={() => setPicked([])} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
            <Button size="sm" className="pv-cta shrink-0 px-4 shadow-glow" onClick={() => openWizard(picked)}>Prenota<ArrowRight /></Button>
          </div>
        </div>
      )}

      {/* PRENOTAZIONE INTERATTIVA */}
      {wizard && (
        <BookingWizard key="wizard" name={data.n} theme={theme} menu={extra.menu} services={copy.services} wa={wa} tel={tel}
          initialItems={wizard.items} initialDay={wizard.day} closedDays={weekKnown ? week.filter((d) => d.closed).map((d) => d.offset) : []}
          onClose={() => setWizard(null)} />
      )}

      {/* LIGHTBOX FOTO */}
      {lightbox && (
        <Lightbox photos={lightbox.photos} index={Math.max(0, Math.min(lightbox.index, lightbox.photos.length - 1))} label={lightbox.label}
          onIndex={(index) => setLightbox((cur) => (cur ? { ...cur, index } : cur))} onClose={() => setLightbox(null)} />
      )}

      {/* STICKY MOBILE */}
      <div className={`pv-sticky-actions fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-2 border-t bg-background/95 p-3 backdrop-blur pv-md:hidden ${design.id === "editorial" ? "pv-editorial-actions" : ""}`}>
        {design.id === "editorial" ? (
          <>
            <Button variant="outline" onClick={() => (page === "home" && document.getElementById("menu") ? jump("menu") : go("menu"))}><UtensilsCrossed />{extra.menuTitle}</Button>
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
