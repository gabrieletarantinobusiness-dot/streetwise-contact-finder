import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone, Star, Clock, MessageCircle, Navigation, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodePreview, THEME_COPY, themeFor, type PreviewTheme } from "@/lib/site-preview";
import food from "@/assets/preview-food.jpg";
import beauty from "@/assets/preview-beauty.jpg";
import health from "@/assets/preview-health.jpg";
import craft from "@/assets/preview-craft.jpg";

const IMAGES: Record<PreviewTheme, string> = { food, beauty, health, craft };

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

function PreviewPage() {
  const { d } = Route.useSearch();
  const data = decodePreview(d);
  if (!data) return <p className="p-10 text-center text-muted-foreground">Anteprima non valida.</p>;
  const theme = themeFor(data.c);
  const copy = THEME_COPY[theme];
  const tel = data.p?.replace(/\s/g, "");
  const wa = tel ? `https://wa.me/${tel.replace(/^\+/, "").replace(/^(?!39)/, "39")}` : undefined;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`;
  const mapSrc = `https://maps.google.com/maps?q=${data.lat},${data.lng}&z=15&output=embed`;

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground md:pb-0">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <span className="truncate font-display text-lg font-bold">{data.n}</span>
          {tel && (
            <Button asChild size="sm"><a href={`tel:${tel}`}><Phone />Chiama</a></Button>
          )}
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <img src={IMAGES[theme]} alt={data.n} width={1280} height={896} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-foreground via-foreground/70 to-foreground/20" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-5 pb-12 pt-28 text-background md:min-h-[70vh]">
          <span className="w-fit rounded-full border border-background/30 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em]">
            {data.c} · {data.t}
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-bold leading-[0.95] md:text-7xl">{data.n}</h1>
          <p className="mt-4 max-w-xl text-lg text-background/85 md:text-xl">{copy.tagline}</p>
          {data.v > 0 && (
            <div className="mt-5 flex items-center gap-2 text-sm">
              <div className="flex text-warning">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < Math.round(data.r) ? "fill-current" : "opacity-40"}`} />
                ))}
              </div>
              <span className="font-semibold">{data.r.toFixed(1)}</span>
              <span className="text-background/75">· {data.v} recensioni su Google</span>
            </div>
          )}
          <div className="mt-8 hidden flex-wrap gap-3 md:flex">
            {wa && <Button asChild size="lg" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{copy.cta}</a></Button>}
            <Button asChild size="lg" variant="secondary"><a href={directions} target="_blank" rel="noreferrer"><Navigation />Indicazioni</a></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Perché sceglierci</p>
        <h2 className="mt-2 max-w-xl text-3xl font-bold md:text-4xl">Tutto quello che ti serve, a due passi da te.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {copy.services.map((s, i) => (
            <div key={s} className="rounded-2xl border bg-card p-6 shadow-card">
              <span className="font-display text-sm text-muted-foreground">0{i + 1}</span>
              <h3 className="mt-6 flex items-center gap-2 text-xl font-semibold"><Check className="h-5 w-5 text-primary" />{s}</h3>
            </div>
          ))}
        </div>
      </section>

      {data.v > 0 && (
        <section className="bg-primary px-5 py-14 text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-2 md:flex-row md:items-end md:justify-between">
            <p className="font-display text-7xl font-bold leading-none md:text-8xl">{data.r.toFixed(1)}<span className="text-3xl opacity-70">/5</span></p>
            <p className="max-w-sm text-lg opacity-90">Il voto medio di {data.v} clienti che ci hanno recensito su Google.</p>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Contatti</p>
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
        </div>
        <iframe title="Mappa" src={mapSrc} className="h-72 w-full rounded-2xl border shadow-card" loading="lazy" />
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
