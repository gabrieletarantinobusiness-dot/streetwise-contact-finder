import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, MessageSquareText, Send, Sparkles, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { editStudioPreview } from "@/lib/studio-chat.functions";
import type { StudioEdit } from "@/lib/studio-chat";
import type { AiContent } from "@/lib/ai-content";
import type { PreviewCustomization } from "@/lib/preview-custom";
import type { CrmLead } from "@/lib/crm-store";

type Message = { role: "user" | "assistant" | "error"; text: string };

const SUGGESTIONS = [
  "Rendi i testi più brevi e leggibili su telefono",
  "Usa uno stile chiaro e un accento verde",
  "Riscrivi il titolo in modo più diretto",
];

export function StudioChat({ lead, content, custom, onApply, canUndo, onUndo }: {
  lead: CrmLead;
  content: AiContent;
  custom: PreviewCustomization;
  onApply: (edit: StudioEdit, attachments: string[]) => void;
  canUndo: boolean;
  onUndo: () => void;
}) {
  const ask = useServerFn(editStudioPreview);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Dimmi cosa vuoi cambiare: applicherò la modifica a questa anteprima e salverò tutto sul lead." },
  ]);

  const run = useMutation({
    mutationFn: (instruction: string) => {
      const { photos: _photos, ...customValues } = custom;
      return ask({ data: {
        instruction,
        business: { name: lead.name, category: lead.category, city: lead.city },
        content,
        custom: customValues,
        photoMode: custom.photos === undefined ? "lead" : custom.photos.length === 0 ? "sector" : "keep",
      } });
    },
    onSuccess: (result, instruction) => {
      if (result.error || !result.edit) {
        setDraft(instruction);
        setMessages((current) => [...current, { role: "error", text: result.error ?? "Modifica non riuscita. Riprova." }]);
        return;
      }
      onApply(result.edit, []);
      setDraft("");
      setMessages((current) => [...current, { role: "assistant", text: result.edit.summary }]);
    },
    onError: (_error, instruction) => {
      setDraft(instruction);
      setMessages((current) => [...current, { role: "error", text: "La chat non è disponibile ora. La tua richiesta è ancora qui: riprova tra poco." }]);
    },
  });

  const submit = () => {
    const instruction = draft.trim();
    if (instruction.length < 2 || run.isPending) return;
    setMessages((current) => [...current, { role: "user", text: instruction }]);
    run.mutate(instruction);
  };

  return (
    <section aria-label="Chat di modifica" className="m-3 overflow-hidden rounded-2xl border bg-card shadow-card lg:m-4">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground"><MessageSquareText className="h-4 w-4" /></span>
          <div><h3 className="text-sm font-semibold">Modifica con la chat</h3><p className="text-xs text-muted-foreground">Solo per {lead.name}</p></div>
        </div>
        {canUndo && <Button type="button" size="sm" variant="ghost" onClick={onUndo}><Undo2 />Annulla</Button>}
      </div>

      <div role="log" aria-live="polite" className="max-h-56 space-y-2 overflow-y-auto p-3 lg:max-h-64">
        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[92%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm leading-relaxed ${message.role === "user" ? "bg-primary text-primary-foreground" : message.role === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground"}`}>
              {message.text}
            </p>
          </div>
        ))}
        {run.isPending && <p className="flex items-center gap-2 px-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />Applico la modifica…</p>}
      </div>

      <div className="flex gap-2 overflow-x-auto border-t px-3 py-2 [scrollbar-width:none]">
        {SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" disabled={run.isPending} onClick={() => setDraft(suggestion)} className="min-h-9 shrink-0 rounded-full border bg-background px-3 text-xs font-medium transition hover:border-primary hover:text-primary">{suggestion}</button>)}
      </div>

      <div className="border-t p-3">
        <Textarea
          aria-label="Descrivi la modifica"
          value={draft}
          disabled={run.isPending}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); }
          }}
          rows={3}
          maxLength={1200}
          placeholder="Es. cambia il titolo, usa un verde più acceso e riduci i testi…"
          className="min-h-20 resize-none text-base"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="hidden text-xs text-muted-foreground sm:block">Invio per applicare · Maiusc+Invio per andare a capo</p>
          <Button type="button" className="w-full min-h-11 sm:w-auto" disabled={draft.trim().length < 2 || run.isPending} onClick={submit}>
            {run.isPending ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{run.isPending ? "Modifica in corso…" : "Applica modifica"}{!run.isPending && <Send />}
          </Button>
        </div>
      </div>
    </section>
  );
}
