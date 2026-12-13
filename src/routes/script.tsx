import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/script")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow, noarchive" },
      { title: "Script di Vendita — LeadHunter" },
      { name: "description", content: "Pitch telefonico, messaggi WhatsApp ed email a freddo pronti da copiare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Script di Vendita — LeadHunter" },
      { property: "og:description", content: "Template testati per vendere siti web alle attività locali." },
    ],
  }),
  component: ScriptPage,
});

const TEMPLATES = [
  {
    id: "phone",
    icon: Phone,
    title: "Pitch telefonico (30 secondi)",
    text: `Buongiorno, parlo con il titolare di {attività}? Sono {nome}, mi occupo di siti web per attività qui a {città}.

Vi chiamo perché cercando "{categoria} a {città}" su Google vi ho trovati con ottime recensioni, ma senza un sito: oggi chi cerca un {categoria} sceglie in pochi secondi, e chi ha un sito con orari, foto e contatti si prende quel cliente.

Vi preparo gratis un'anteprima di come sarebbe il vostro sito, senza impegno. Vi va se ve la mando su WhatsApp entro domani?

— OBIEZIONI —
"Ho già Instagram" → Ottimo, ed è perfetto per chi vi segue già. Il sito serve a chi ancora non vi conosce e cerca su Google: lo colleghiamo direttamente al vostro profilo.

"Non ho budget" → Capisco. Partiamo da una pagina essenziale a un costo che si ripaga con un paio di clienti in più. Intanto l'anteprima è gratuita: la guardate e decidete.

"Lavoro col passaparola" → È il miglior complimento. Ma anche chi riceve il passaparola vi cerca su Google prima di chiamare: il sito conferma la fiducia e fa trovare subito il numero.`,
  },
  {
    id: "wa",
    icon: MessageCircle,
    title: "Messaggio WhatsApp / SMS",
    text: `Buongiorno {attività}! Sono {nome} 👋 Ho visto la vostra scheda su Google, complimenti per le recensioni! Ho notato che non avete ancora un sito web: ne realizzo per attività di {città}. Se vi va vi preparo gratis un'anteprima del vostro, così vedete com'è senza impegno. Posso mandarvela?`,
  },
  {
    id: "followup",
    icon: MessageCircle,
    title: "Follow-up WhatsApp (dopo 2-3 giorni)",
    text: `Buongiorno {attività}, sono {nome} 🙂 Vi avevo scritto qualche giorno fa: l'anteprima gratuita del vostro sito è pronta! Ve la mando qui su WhatsApp? Bastano 30 secondi per vederla, senza impegno.`,
  },
  {
    id: "email",
    icon: Mail,
    title: "Email a freddo",
    text: `Oggetto: Un'anteprima gratuita del sito di {attività}

Buongiorno,

sono {nome}, web designer a {città}. Ho notato che {attività} ha ottime recensioni su Google ma non ha ancora un sito web.

Ho pensato di prepararvi un'anteprima gratuita: una pagina con i vostri servizi, orari, foto e un pulsante per chiamarvi o scrivervi su WhatsApp.

Vi basta rispondere "sì" a questa email e ve la invio entro 48 ore, senza alcun impegno.

Un saluto,
{nome}`,
  },
];

function ScriptPage() {
  const [vars, setVars] = useState({ nome: "", attività: "", città: "", categoria: "" });
  const [texts, setTexts] = useState<Record<string, string>>(Object.fromEntries(TEMPLATES.map((t) => [t.id, t.text])));

  const fill = (s: string) =>
    s.replace(/\{(nome|attività|città|categoria)\}/g, (m, k: keyof typeof vars) => vars[k] || m);

  const copy = async (id: string) => {
    await navigator.clipboard.writeText(fill(texts[id] ?? ""));
    toast.success("Testo copiato negli appunti");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:py-10">
      <h1 className="text-3xl font-bold">Script di vendita</h1>
      <p className="text-muted-foreground">Compila i campi: i segnaposto vengono sostituiti quando copi.</p>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl border bg-card p-3 md:grid-cols-4">
        {(Object.keys(vars) as (keyof typeof vars)[]).map((k) => (
          <Input key={k} placeholder={`{${k}}`} value={vars[k]} onChange={(e) => setVars({ ...vars, [k]: e.target.value })} />
        ))}
      </div>

      <div className="mt-6 grid gap-5">
        {TEMPLATES.map((t) => (
          <section key={t.id} className="rounded-xl border bg-card p-4 shadow-card">
            <header className="mb-3 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-foreground"><t.icon className="h-4 w-4" /></span>
              <h2 className="font-semibold">{t.title}</h2>
              <Button size="sm" className="ml-auto" onClick={() => copy(t.id)}><Copy className="h-4 w-4" />Copia testo</Button>
            </header>
            <Textarea
              value={texts[t.id]}
              onChange={(e) => setTexts({ ...texts, [t.id]: e.target.value })}
              rows={t.id === "phone" ? 16 : t.id === "email" ? 12 : 5}
              className="text-sm leading-relaxed"
            />
          </section>
        ))}
      </div>
    </div>
  );
}
