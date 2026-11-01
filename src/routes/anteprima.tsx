import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone, Star, Clock, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodePreview, THEME_COPY, themeFor } from "@/lib/site-preview";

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
  const copy = THEME_COPY[themeFor(data.c)];
  const tel = data.p?.replace(/\s/g, "");
  const wa = tel ? `https://wa.me/${tel.replace(/^\+/, "").replace(/^(?!39)/, "39")}` : undefined;
  const mapSrc = `https://maps.google.com/maps?q=${data.lat},${data.lng}&z=15&output=embed`;

  return (
    <div className="bg-background text-foreground">
      <section className="bg-primary px-6 py-20 text-center text-primary-foreground">
        <p className="text-sm uppercase tracking-widest opacity-80">{data.c} · {data.t}</p>
        <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl font-bold md:text-6xl">{data.n}</h1>
        <p className="mt-4 text-lg opacity-90">{copy.tagline}</p>
        {data.v > 0 && (
          <p className="mt-4 inline-flex items-center gap-1 rounded-full bg-background/15 px-4 py-1 text-sm">
            <Star className="h-4 w-4 fill-current" /> {data.r.toFixed(1)} su Google · {data.v} recensioni
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {tel && <Button asChild size="lg" variant="secondary"><a href={`tel:${tel}`}><Phone />Chiama ora</a></Button>}
          {wa && <Button asChild size="lg" variant="whatsapp"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{copy.cta}</a></Button>}
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-6 py-14 md:grid-cols-3">
        {copy.services.map((s) => (
          <div key={s} className="rounded-xl border bg-card p-6 text-center shadow-sm">
            <h2 className="font-display text-lg font-semibold">{s}</h2>
          </div>
        ))}
      </section>

      <section className="mx-auto grid max-w-5xl gap-8 px-6 pb-16 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Dove trovarci</h2>
          <p className="flex gap-2"><MapPin className="h-5 w-5 shrink-0 text-primary" />{data.a}</p>
          {data.p && <p className="flex gap-2"><Phone className="h-5 w-5 text-primary" />{data.p}</p>}
          <p className="flex gap-2"><Clock className="h-5 w-5 text-primary" />Orari indicati sulla scheda Google</p>
          {data.m && <a className="text-primary underline" href={data.m} target="_blank" rel="noreferrer">Vedi su Google Maps</a>}
        </div>
        <iframe title="Mappa" src={mapSrc} className="h-64 w-full rounded-xl border" loading="lazy" />
      </section>

      <footer className="border-t bg-muted px-6 py-6 text-center text-sm text-muted-foreground">
        Bozza realizzata per {data.n}. Vuoi metterla online con il tuo dominio? Rispondi al messaggio su WhatsApp.
      </footer>
    </div>
  );
}
