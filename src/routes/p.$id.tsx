import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { trackPreviewOpening } from "@/lib/preview-tracking.functions";

export const Route = createFileRoute("/p/$id")({
  head: () => ({ meta: [
    { title: "Apri la tua anteprima — LeadHunter" },
    { name: "description", content: "Il link alla bozza del sito della tua attività." },
    { property: "og:title", content: "La tua anteprima — LeadHunter" },
    { property: "og:description", content: "Guarda la bozza del sito preparata per la tua attività." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  loader: async ({ params }) => {
    if (!/^[a-z0-9]{4,16}$/.test(params.id)) return { preview: null };
    const { data } = await supabase.rpc("get_preview_link", { _id: params.id });
    return { preview: typeof data === "string" && data ? data : null };
  },
  component: OpenPreview,
  errorComponent: Missing,
  notFoundComponent: Missing,
});

function OpenPreview() {
  const { preview } = Route.useLoaderData();
  const { id } = Route.useParams();
  const navigate = Route.useNavigate();
  const track = useServerFn(trackPreviewOpening);
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (!preview || started.current === id) return;
    started.current = id;
    void (async () => {
      try {
        if (await track({ data: { id } })) window.__lovableEvents?.track?.("project.preview_opened", {});
      } catch { /* A tracking failure must never block the public preview. */ }
      await navigate({ to: "/anteprima", search: { d: preview, pg: undefined }, replace: true });
    })();
  }, [id, preview, navigate, track]);
  return preview ? <div className="flex min-h-screen items-center justify-center text-muted-foreground">Apertura anteprima…</div> : <Missing />;
}

function Missing() {
  return <div className="flex min-h-screen items-center justify-center p-6 text-center text-muted-foreground">Anteprima non trovata o non più disponibile.</div>;
}
