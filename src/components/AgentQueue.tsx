import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Check, Loader2, Mail, PenLine, Send, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { crm, flushCrmLead, useCrm } from "@/lib/crm-store";
import { recordEmailsSent } from "@/lib/email-quota";
import { decideAgentEmail, getDiscordStatus, linkDiscord, updateDiscordDrafts, prepareAgentEmails, rewriteAgentEmail } from "@/lib/agent.functions";

interface Draft {
  id: string;
  lead_id: string;
  lead_name: string;
  recipient: string;
  subject: string;
  body: string;
  error: string | null;
}

const fail = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "Operazione non riuscita");

/** The approval queue: drafts leave only after approval here or in Discord. */
export function AgentQueue({ userId, onSent }: { userId: string; onSent: () => void }) {
  const leads = useCrm();
  const [setup, setSetup] = useState(false);
  const [channelId, setChannelId] = useState("");
  const client = useQueryClient();
  const key = ["agent-approvals", userId];
  const refresh = () => client.invalidateQueries({ queryKey: key });
  const prepareFn = useServerFn(prepareAgentEmails);
  const statusFn = useServerFn(getDiscordStatus);
  const linkFn = useServerFn(linkDiscord);
  const syncFn = useServerFn(updateDiscordDrafts);

  const drafts = useQuery({
    queryKey: key,
    refetchInterval: 30_000,
    queryFn: async (): Promise<Draft[]> => {
      const { data, error } = await supabase
        .from("ai_approvals")
        .select("id,lead_id,lead_name,recipient,subject,body,error")
        .eq("user_id", userId)
        .eq("status", "pending")
        .order("created_at")
        .order("id")
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
  const status = useQuery({ queryKey: ["discord-status", userId], queryFn: () => statusFn(), staleTime: 60_000 });

  // Emails approved from Discord are marked as sent on the CRM cards too.
  const sent = useQuery({
    queryKey: ["agent-sent", userId],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_approvals")
        .select("lead_id,decided_at")
        .eq("user_id", userId)
        .eq("status", "sent")
        .order("decided_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
  useEffect(() => {
    for (const row of sent.data ?? []) {
      const lead = leads.find((l) => l.id === row.lead_id);
      if (lead && !lead.emailSentAt)
        crm.update(lead.id, { emailSentAt: row.decided_at ?? new Date().toISOString() });
    }
  }, [sent.data, leads]);

  const prepare = useMutation({
    mutationFn: async () => {
      // Leads saved a moment ago must reach the cloud before the agent reads them.
      await Promise.all(
        leads
          .filter((l) => !l.emailSentAt && l.emails?.[0])
          .slice(0, 60)
          .map((l) => flushCrmLead(l.id)),
      );
      return prepareFn();
    },
    onSuccess: (r) => {
      void refresh();
      if (r.created) toast.success(`${r.created} email pronte da approvare${r.discordNotified ? ` · ${r.discordNotified} inviate anche su Discord` : r.notified ? ` · ${r.notified} inviate anche su Telegram` : ""}${r.remaining ? ` · altre ${r.remaining} al prossimo clic` : ""}`);
      else toast.info(r.noEmail ? `Nessuna nuova email da preparare: ${r.noEmail} lead non hanno ancora un indirizzo.` : "Nessuna nuova email da preparare: tutti i lead con un indirizzo sono già in coda o contattati.");
    },
    onError: fail,
  });
  const link = useMutation({
    mutationFn: () => linkFn({ data: { channelId: channelId.trim() } }),
    onSuccess: (r) => { void client.invalidateQueries({ queryKey: ["discord-status", userId] }); setSetup(false); toast.success(`Discord collegato a #${r.channelName}`); },
    onError: fail,
  });
  const sync = useMutation({ mutationFn: () => syncFn(), onSuccess: (r) => { toast.info(`${r.notified} di ${r.total} bozze aggiornate su Discord.`); }, onError: fail });

  const list = drafts.data ?? [];
  const dc = status.data;
  return (
    <section aria-labelledby="agent-title" className="mt-6 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          <Bot className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="agent-title" className="text-base font-semibold">
            Agente email
          </h2>
          <p className="text-sm text-muted-foreground">
            Prepara fino a 20 email per lead già salvati nel CRM. Le approvi una per volta: non
            parte nulla senza il tuo OK.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dc?.linked ? (
            <><span className="flex items-center gap-1 text-sm text-success"><Check className="h-4 w-4" />Discord: #{dc.channelName}</span><Button variant="outline" onClick={() => setSetup(!setup)}>Configura Discord</Button><Button variant="outline" disabled={sync.isPending} onClick={() => sync.mutate()}>Aggiorna bozze su Discord</Button></>
          ) : dc?.available ? (
            <Button variant="outline" onClick={() => setSetup(!setup)}><Send className="h-4 w-4" />Collega Discord</Button>
          ) : dc ? (
            <span className="text-sm text-muted-foreground">Bot Discord non ancora collegato</span>
          ) : null}
          <Button disabled={prepare.isPending} onClick={() => prepare.mutate()}>
            {prepare.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
            Prepara email con l'agente
          </Button>
        </div>
      </div>
      {status.isError && <p role="alert" className="mt-3 text-sm text-destructive">Non riesco a verificare Discord. Le approvazioni nel CRM restano disponibili.</p>}
      {dc?.linked && !dc.endpointConfigured && <p className="mt-3 text-sm text-muted-foreground">Canale collegato, ma i pulsanti Discord attendono la configurazione dell'indirizzo interazioni. Apri Configura Discord.</p>}
      {setup && dc && <div className="mt-4 grid min-w-0 gap-3 rounded-lg border p-3 text-sm">
        <h3 className="font-semibold">Configura Discord</h3>
        <p>1. Invita il bot nel tuo server e crea un canale testuale privato, visibile solo a te e al bot.</p>
        {dc.inviteUrl && <a href={dc.inviteUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">Invita Leadshunter su Discord</a>}
        <p>2. In Discord attiva Impostazioni → Avanzate → Modalità sviluppatore. Tieni premuto sul canale e scegli Copia ID canale.</p>
        <Label htmlFor="discord-channel">ID del canale privato</Label>
        <Input id="discord-channel" inputMode="numeric" value={channelId} onChange={(e) => setChannelId(e.target.value)} placeholder="Incolla l'ID del canale" />
        <p>Le bozze contengono indirizzi email e testi dei clienti. Collegando il canale autorizzi l'invio lì; solo il proprietario del bot potrà dare l'ok.</p>
        <Button className="justify-self-start" disabled={link.isPending || !/^\d{17,20}$/.test(channelId.trim())} onClick={() => link.mutate()}>Collega questo canale</Button>
        <p>3. Nel Discord Developer Portal apri la tua applicazione → General Information → Interactions Endpoint URL. Incolla l'indirizzo sotto e salva, dopo aver pubblicato l'app.</p>
        <Label htmlFor="discord-endpoint">Indirizzo interazioni Discord</Label>
        <Input id="discord-endpoint" readOnly value={dc.endpoint} className="min-w-0 text-xs" />
        <Button variant="outline" className="justify-self-start" onClick={() => { void client.invalidateQueries({ queryKey: ["discord-status", userId] }); }}>Verifica configurazione Discord</Button>
      </div>}
      {drafts.isError && <p role="alert" className="mt-3 text-sm text-destructive">Non riesco a leggere la coda: riprova tra poco.</p>}
      {list.length > 0 && (
        <>
          <p className="mt-4 text-sm font-medium">{list.length} email in attesa di approvazione</p>
          <ul className="mt-2 grid gap-3 lg:grid-cols-2">
            {list.map((d) => (
              <li key={d.id}>
                <DraftCard
                  draft={d}
                  onChange={() => void refresh()}
                  onSent={(leadId) => {
                    crm.update(leadId, { emailSentAt: new Date().toISOString() });
                    recordEmailsSent(1);
                    onSent();
                  }}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function DraftCard({
  draft,
  onChange,
  onSent,
}: {
  draft: Draft;
  onChange: () => void;
  onSent: (leadId: string) => void;
}) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  // A rewrite (here or from Discord) replaces the text shown in the card.
  useEffect(() => { setSubject(draft.subject); setBody(draft.body); }, [draft.subject, draft.body]);
  const decideFn = useServerFn(decideAgentEmail);
  const rewriteFn = useServerFn(rewriteAgentEmail);
  const edited = subject.trim() !== draft.subject || body.trim() !== draft.body;

  const decide = useMutation({
    mutationFn: (v: { decision: "send" | "reject"; provider?: "brevo" | "gmail" }) =>
      decideFn({
        data: {
          id: draft.id,
          decision: v.decision,
          provider: v.provider ?? "brevo",
          ...(v.decision === "send" && edited ? { subject, body } : {}),
        },
      }),
    onSuccess: (r, v) => {
      if (v.decision === "send") {
        onSent(draft.lead_id);
        toast.success(
          `Email inviata a ${draft.recipient}${v.provider === "gmail" ? " da Gmail" : ""}`,
        );
      } else toast.success("Bozza rifiutata: non verrà inviato nulla.");
      onChange();
    },
    onError: (e) => {
      fail(e);
      onChange();
    },
  });
  const rewrite = useMutation({
    mutationFn: () => rewriteFn({ data: { id: draft.id, instruction } }),
    onSuccess: (r) => {
      setSubject(r.subject);
      setBody(r.body);
      setInstruction("");
      setOpen(false);
      onChange();
      toast.success("Bozza riscritta: controllala prima di approvare.");
    },
    onError: fail,
  });
  const busy = decide.isPending || rewrite.isPending;
  const s = `agent-subject-${draft.id}`,
    b = `agent-body-${draft.id}`,
    w = `agent-rewrite-${draft.id}`;

  return (
    <article className="flex h-full flex-col gap-3 rounded-lg border bg-background p-3">
      <header className="min-w-0">
        <h3 className="truncate text-sm font-semibold">{draft.lead_name}</h3>
        <p className="truncate text-xs text-muted-foreground">A: {draft.recipient}</p>
      </header>
      <div className="grid gap-1.5">
        <Label htmlFor={s}>Oggetto</Label>
        <Input
          id={s}
          value={subject}
          maxLength={150}
          disabled={busy}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={b}>Testo</Label>
        <Textarea
          id={b}
          value={body}
          rows={9}
          maxLength={6000}
          disabled={busy}
          onChange={(e) => setBody(e.target.value)}
          className="text-sm leading-relaxed"
        />
      </div>
      {draft.error && (
        <p role="alert" className="text-xs text-destructive">
          Ultimo tentativo non riuscito: {draft.error}
        </p>
      )}
      {open && (
        <form
          className="grid gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (instruction.trim().length >= 3) rewrite.mutate();
          }}
        >
          <Label htmlFor={w}>Cosa deve cambiare l'AI?</Label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              id={w}
              value={instruction}
              maxLength={500}
              placeholder="es. più breve, tono più informale"
              disabled={busy}
              onChange={(e) => setInstruction(e.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={busy || instruction.trim().length < 3}
            >
              {rewrite.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Riscrivi
            </Button>
          </div>
        </form>
      )}
      <div className="mt-auto flex flex-wrap gap-2">
        <Button
          disabled={busy}
          onClick={() => decide.mutate({ decision: "send", provider: "brevo" })}
        >
          {decide.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Approva e invia
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => decide.mutate({ decision: "send", provider: "gmail" })}
        >
          <Mail className="h-4 w-4" />
          Invia da Gmail
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => setOpen((o) => !o)}>
          <PenLine className="h-4 w-4" />
          Chiedi modifica all'AI
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => decide.mutate({ decision: "reject" })}
        >
          <X className="h-4 w-4" />
          Rifiuta
        </Button>
      </div>
    </article>
  );
}
