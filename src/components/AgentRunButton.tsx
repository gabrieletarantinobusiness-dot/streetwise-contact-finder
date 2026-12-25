import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSearchAuth } from "@/components/AuthProvider";
import { crm, flushCrmLead, previewLink } from "@/lib/crm-store";
import { discoverLeadEmailAutomatically } from "@/lib/auto-email";
import { findLeadEmailsFree } from "@/lib/free-emails.functions";
import { prepareAgentEmailsFor } from "@/lib/agent.functions";
import { generateSiteContent } from "@/lib/ai-content.functions";
import { aiContentSchema } from "@/lib/ai-content";
import { provinceTowns, searchPlaces } from "@/lib/places.functions";
import { searchDirectory } from "@/lib/directory.functions";
import { mergeLeads } from "@/lib/sweep";
import { leadScore, type Lead } from "@/lib/leads-data";
import { previewFromLead } from "@/lib/site-preview";
import { PREVIEW_DESIGN_IDS } from "@/lib/preview-custom";
import { previewDesign } from "@/lib/site-engine";
import { sectorFor } from "@/lib/sectors";

const BATCH_SIZE = 20;

interface LayoutCheck {
  ok: boolean;
  reason?: string;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function checkPreviewLayout(url: string): Promise<LayoutCheck> {
  const frame = document.createElement("iframe");
  frame.title = "Controllo anteprima";
  frame.style.cssText =
    "position:fixed;left:-10000px;top:0;width:390px;height:844px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(frame);
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error("Anteprima non caricata in tempo")),
        15_000,
      );
      frame.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      frame.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error("Anteprima non raggiungibile"));
      };
      frame.src = url;
    });
    await delay(500);
    const doc = frame.contentDocument;
    if (!doc?.body || !doc.querySelector(".pv-glass-bg") || !doc.querySelector("h1")) {
      return { ok: false, reason: "contenuto principale mancante" };
    }
    if (!doc.querySelector('meta[name="viewport"]')) {
      return { ok: false, reason: "viewport mobile mancante" };
    }
    for (const width of [390, 1280]) {
      frame.style.width = `${width}px`;
      await delay(150);
      const root = doc.documentElement;
      if (
        root.scrollWidth > frame.clientWidth + 2 ||
        doc.body.scrollWidth > frame.clientWidth + 2
      ) {
        return { ok: false, reason: `elementi oltre il bordo a ${width}px` };
      }
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "controllo anteprima non riuscito",
    };
  } finally {
    frame.remove();
  }
}

export function AgentRunButton({
  province,
  disabled = false,
  onBusyChange,
}: {
  province: string;
  disabled?: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const { user } = useSearchAuth();
  const listTowns = useServerFn(provinceTowns);
  const findDirectory = useServerFn(searchDirectory);
  const findPlaces = useServerFn(searchPlaces);
  const findFree = useServerFn(findLeadEmailsFree);
  const writeContent = useServerFn(generateSiteContent);
  const prepareEmails = useServerFn(prepareAgentEmailsFor);
  const cancelled = useRef(false);
  const [run, setRun] = useState<{ phase: string; done: number; total: number } | null>(null);

  const start = async () => {
    if (!user || run || disabled || !province.trim()) return;
    cancelled.current = false;
    let failedReads = 0;
    let all: Lead[] = [];
    try {
      onBusyChange(true);
      setRun({ phase: "Cerco attività", done: 0, total: 0 });
      const towns = await listTowns({ data: { province: province.trim() } });
      if (!towns.length)
        throw new Error(
          "Non trovo comuni per questa provincia: controlla il nome nel campo di ricerca.",
        );
      setRun({ phase: "Cerco attività", done: 0, total: towns.length });
      for (let i = 0; i < towns.length; i++) {
        if (cancelled.current) break;
        const town = towns[i]!;
        setRun({ phase: `Cerco a ${town}`, done: i, total: towns.length });
        const [pg, osm] = await Promise.allSettled([
          findDirectory({ data: { query: town, categories: [] } }),
          findPlaces({ data: { query: `${town}, ${province.trim()}`, radius: 5, categories: [] } }),
        ]);
        for (const result of [pg, osm]) {
          if (result.status === "rejected") {
            failedReads++;
            continue;
          }
          all = mergeLeads(all, result.value.leads);
        }
        const freshNoSite = all.filter((lead) => !lead.website && !crm.isSaved(lead.id));
        if (freshNoSite.length >= BATCH_SIZE) break;
      }
      if (cancelled.current) {
        toast.info("Ricerca agenti fermata. I lead trovati restano nei risultati.");
        return;
      }
      const batch = all
        .filter((lead) => !lead.website && !crm.isSaved(lead.id))
        .sort((a, b) => leadScore(b) - leadScore(a))
        .slice(0, BATCH_SIZE);
      if (!batch.length) {
        toast.info("Non ho trovato nuovi lead senza sito indicato in questa scansione.");
        return;
      }

      const preparedIds: string[] = [];
      let repairedLayouts = 0;
      let layoutIssues = 0;
      let copyFallbacks = 0;
      for (let i = 0; i < batch.length; i++) {
        if (cancelled.current) break;
        let lead = batch[i]!;
        setRun({ phase: `Preparo ${lead.name}`, done: i, total: batch.length });
        crm.add(lead);
        await flushCrmLead(lead.id);

        if (!lead.emails?.length) {
          const lookup = await discoverLeadEmailAutomatically(lead, findFree);
          if (lookup.patch) lead = { ...lead, ...lookup.patch };
        }

        if (!aiContentSchema.safeParse(lead.aiContent).success) {
          const ai = await writeContent({
            data: {
              name: lead.name,
              category: lead.category,
              city: (lead.city || "").split(",")[0] || lead.city,
              ...(lead.address ? { address: lead.address } : {}),
            },
          });
          if (ai.content && aiContentSchema.safeParse(ai.content).success) {
            lead = { ...lead, aiContent: ai.content };
            crm.update(lead.id, { aiContent: ai.content });
          } else if (ai.error) {
            copyFallbacks++;
          }
        }
        await flushCrmLead(lead.id);

        const previewPath = new URL(previewLink(lead, user.id)).pathname;
        const url = `${window.location.origin}${previewPath}?qa=${Date.now()}`;
        let layout = await checkPreviewLayout(url);
        if (!layout.ok && !lead.customPreview?.design) {
          const current = previewDesign(previewFromLead(lead)).id;
          const variants = sectorFor(lead.category).designs.filter(
            (design) => PREVIEW_DESIGN_IDS.includes(design) && design !== current,
          );
          for (const design of variants) {
            const customPreview = { ...lead.customPreview, design };
            crm.update(lead.id, { customPreview });
            await flushCrmLead(lead.id);
            const candidate = { ...lead, customPreview };
            const candidatePath = new URL(previewLink(candidate, user.id)).pathname;
            layout = await checkPreviewLayout(
              `${window.location.origin}${candidatePath}?qa=${Date.now()}`,
            );
            if (layout.ok) {
              lead = candidate;
              repairedLayouts++;
              break;
            }
          }
          if (!layout.ok) {
            crm.update(lead.id, { customPreview: lead.customPreview ?? {} });
            await flushCrmLead(lead.id);
          }
        }
        if (!layout.ok) layoutIssues++;
        if (lead.emails?.length && !lead.website) preparedIds.push(lead.id);
      }

      if (cancelled.current) {
        toast.info("Preparazione fermata. Le modifiche salvate restano nel CRM.");
        return;
      }
      if (!preparedIds.length) {
        toast.info(
          `Ho salvato e controllato ${batch.length} anteprime, ma non ho trovato email pubbliche.${layoutIssues ? ` ${layoutIssues} anteprime richiedono un controllo manuale.` : ""}`,
        );
        return;
      }
      setRun({ phase: "Creo le bozze da approvare", done: batch.length, total: batch.length });
      const result = await prepareEmails({ data: { leadIds: preparedIds } });
      toast.success(
        `${result.created} bozze pronte${result.discordNotified ? ` · ${result.discordNotified} inviate su Discord` : ""}${repairedLayouts ? ` · ${repairedLayouts} anteprime corrette` : ""}${layoutIssues ? ` · ${layoutIssues} da controllare nel CRM` : ""}${failedReads ? ` · ${failedReads} letture non riuscite` : ""}`,
      );
      if (copyFallbacks) {
        toast.warning(
          `${copyFallbacks} anteprime usano i testi standard: l'AI non ha generato contenuti validi.`,
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Avvio agenti non riuscito.");
    } finally {
      setRun(null);
      onBusyChange(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        disabled={!user || !!run || disabled || !province.trim()}
        onClick={() => void start()}
        title="Scansiona questa provincia, prepara fino a 20 lead e bozze; gli invii aspettano il tuo OK."
      >
        {run ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
        {run ? `${run.phase} · ${run.done}/${run.total}` : "Avvia agenti · prepara 20 lead"}
      </Button>
      {run && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            cancelled.current = true;
          }}
        >
          Ferma
        </Button>
      )}
      {!run && (
        <span className="text-xs text-muted-foreground">
          Cerca in tutti i comuni e categorie; trova contatti, genera testi, controlla il layout e
          prepara le bozze per Discord. Massimo 20 lead per avvio.
        </span>
      )}
    </div>
  );
}
