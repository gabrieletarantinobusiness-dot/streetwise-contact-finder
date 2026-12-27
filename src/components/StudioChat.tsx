import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, LoaderCircle, MessageSquareText, Send, Sparkles, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { editStudioPreview } from "@/lib/studio-chat.functions";
import { MAX_CHAT_ATTACHMENTS, studioAttachmentSchema, type StudioEdit } from "@/lib/studio-chat";
import { fileToPreviewPhoto } from "@/lib/preview-custom";
import type { AiContent } from "@/lib/ai-content";
import type { PreviewCustomization } from "@/lib/preview-custom";
import type { CrmLead } from "@/lib/crm-store";

type Message = { role: "user" | "assistant" | "error"; text: string; attachments?: string[] };

const SUGGESTIONS = [
  "Rendi i testi più brevi e leggibili su telefono",
  "Usa uno stile chiaro e un accento verde",
  "Riscrivi il titolo in modo più diretto",
];

const DEFAULT_ATTACHMENT_INSTRUCTION = "Aggiungi le foto allegate all’anteprima.";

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
  const [attachments, setAttachments] = useState<string[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Dimmi cosa vuoi cambiare: applicherò la modifica a questa anteprima e salverò tutto sul lead." },
  ]);

  const addAttachments = async (files: FileList | null) => {
    if (!files?.length || photoBusy) return;
    const slots = MAX_CHAT_ATTACHMENTS - attachments.length;
    if (slots <= 0) { toast.error(`Puoi allegare al massimo ${MAX_CHAT_ATTACHMENTS} foto.`); return; }
    setPhotoBusy(true);
    try {
      const added: string[] = [];
      let errorText = "";
      for (const file of Array.from(files).slice(0, slots)) {
        try {
          const photo = await fileToPreviewPhoto(file);
          const parsed = studioAttachmentSchema.safeParse(photo);
          if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "La foto resta troppo grande dopo la compressione.");
          if (!added.includes(parsed.data) && !attachments.includes(parsed.data)) added.push(parsed.data);
        } catch (error) {
          errorText ||= error instanceof Error ? error.message : "Foto non caricata";
        }
      }
      if (added.length) setAttachments((current) => [...current, ...added].slice(0, MAX_CHAT_ATTACHMENTS));
      if (errorText) toast.error(errorText);
    } finally {
      setPhotoBusy(false);
    }
  };

  const run = useMutation({
    mutationFn: (request: { instruction: string; photos: string[] }) => {
      const { photos: _photos, ...customValues } = custom;
      return ask({ data: {
        instruction: request.instruction,
        business: { name: lead.name, category: lead.category, city: lead.city },
        content,
        custom: customValues,
        photoMode: custom.photos === undefined ? "lead" : custom.photos.length === 0 ? "sector" : "keep",
        attachments: request.photos,
      } });
    },
    onSuccess: (result, request) => {
      if (result.error || !result.edit) {
        setDraft(request.instruction);
        setMessages((current) => [...current, { role: "error", text: result.error ?? "Modifica non riuscita. Riprova." }]);
        return;
      }
      onApply(result.edit, request.photos);
      setDraft("");
      setAttachments([]);
      setMessages((current) => [...current, { role: "assistant", text: result.edit.summary }]);
    },
    onError: (error, request) => {
      setDraft(request.instruction);
      setMessages((current) => [...current, { role: "error", text: "La chat non è disponibile ora. La tua richiesta è ancora qui: riprova tra poco." }]);
    },
  });

  const submit = () => {
    const instruction = draft.trim() || (attachments.length ? DEFAULT_ATTACHMENT_INSTRUCTION : "");
    if (instruction.length < 2 || run.isPending || photoBusy) return;
    const photos = [...attachments];
    setMessages((current) => [...current, { role: "user", text: instruction, attachments: photos }]);
    run.mutate({ instruction, photos });
  };

  const busy = run.isPending || photoBusy;
  const canAttach = !busy && attachments.length < MAX_CHAT_ATTACHMENTS;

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
            <div className={`max-w-[92%] space-y-2 rounded-2xl px-3 py-2 text-sm leading-relaxed ${message.role === "user" ? "bg-primary text-primary-foreground" : message.role === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground"}`}>
              <p className="whitespace-pre-line">{message.text}</p>
              {!!message.attachments?.length && (
                <div className="flex flex-wrap gap-1.5">
                  {message.attachments.map((photo, photoIndex) => (
                    <img key={`${photoIndex}-${photo.slice(0, 24)}`} src={photo} alt={`Foto allegata ${photoIndex + 1}`} className="h-12 w-12 rounded-lg object-cover" />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {run.isPending && <p className="flex items-center gap-2 px-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />Applico la modifica…</p>}
      </div>

      <div className="flex gap-2 overflow-x-auto border-t px-3 py-2 [scrollbar-width:none]">
        {SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" disabled={busy} onClick={() => setDraft(suggestion)} className="min-h-9 shrink-0 rounded-full border bg-background px-3 text-xs font-medium transition hover:border-primary hover:text-primary">{suggestion}</button>)}
      </div>

      <div className="border-t p-3">
        {!!attachments.length && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {attachments.map((photo, index) => (
              <div key={`${index}-${photo.slice(0, 24)}`} className="relative">
                <img src={photo} alt={`Foto da allegare ${index + 1}`} className="h-14 w-14 rounded-xl border object-cover" />
                <button
                  type="button"
                  aria-label={`Rimuovi foto allegata ${index + 1}`}
                  disabled={busy}
                  onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))}
                  className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground shadow-sm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <span className="text-xs text-muted-foreground">{attachments.length}/{MAX_CHAT_ATTACHMENTS}</span>
          </div>
        )}
        <Textarea
          aria-label="Descrivi la modifica"
          value={draft}
          disabled={busy}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); }
          }}
          rows={3}
          maxLength={1200}
          placeholder="Es. cambia il titolo, usa un verde più acceso e riduci i testi…"
          className="min-h-20 resize-none text-base"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label
            title="JPEG, PNG o WebP, massimo 8 MB; fino a 4 foto compresse automaticamente."
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${canAttach ? "hover:border-primary hover:text-primary" : "pointer-events-none opacity-50"}`}
          >
            {photoBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {photoBusy ? "Preparo le foto…" : "Allega foto"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              disabled={!canAttach}
              onChange={(event) => { void addAttachments(event.target.files); event.target.value = ""; }}
            />
          </label>
          <p className="hidden text-xs text-muted-foreground xl:block">Invio per applicare · Maiusc+Invio per andare a capo</p>
          <Button
            type="button"
            className="ml-auto min-h-11 w-full sm:w-auto"
            disabled={(draft.trim().length < 2 && attachments.length === 0) || busy}
            onClick={submit}
          >
            {run.isPending ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{run.isPending ? "Modifica in corso…" : "Applica modifica"}{!run.isPending && <Send />}
          </Button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">Puoi allegare fino a {MAX_CHAT_ATTACHMENTS} foto (JPEG, PNG o WebP): la chat può leggerle o inserirle nell’anteprima.</p>
      </div>
    </section>
  );
}
