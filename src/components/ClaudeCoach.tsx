import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Sparkles, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { askCoach } from "@/lib/claude.functions";
import type { Lead } from "@/lib/leads-data";

const MODES = [["reply", "Rispondi"], ["script", "Script chiamata"], ["advice", "Consigli pitch"]] as const;
type Mode = (typeof MODES)[number][0];

export function ClaudeCoach({ lead, previewUrl }: { lead: Lead; previewUrl: string }) {
  const ask = useServerFn(askCoach);
  const [mode, setMode] = useState<Mode>("reply");
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const run = useMutation({
    mutationFn: () => ask({ data: { mode, text: mode === "reply" ? text : undefined, lead: { name: lead.name, category: lead.category, city: lead.city, hasWebsite: !!lead.website, rating: lead.rating || undefined, reviews: lead.reviews || undefined, previewUrl } } }),
    onSuccess: (r) => { if (r.error) toast.error(r.error); else setOut(r.text ?? ""); },
    onError: () => toast.error("Claude non è disponibile ora, riprova tra poco."),
  });
  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <p className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" />Coach vendita (Claude)</p>
      <div className="flex flex-wrap gap-1">
        {MODES.map(([k, l]) => <Button key={k} size="sm" variant={mode === k ? "default" : "outline"} onClick={() => { setMode(k); setOut(""); }}>{l}</Button>)}
      </div>
      {mode === "reply" && <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} aria-label="Risposta del titolare" placeholder="Incolla qui la risposta del titolare…" className="resize-none rounded-md border bg-background px-3 py-2 text-sm" />}
      <Button size="sm" disabled={run.isPending || (mode === "reply" && !text.trim())} onClick={() => run.mutate()}>
        {run.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{run.isPending ? "Claude sta scrivendo…" : "Genera"}
      </Button>
      {out && (
        <div className="grid gap-2">
          <p className="whitespace-pre-line rounded-md bg-muted p-3 text-sm">{out}</p>
          <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(out.split(/\nPerché:/)[0]!.trim()); toast.success("Copiato"); }}><Copy className="h-4 w-4" />Copia testo</Button>
        </div>
      )}
    </div>
  );
}
