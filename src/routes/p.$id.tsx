import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { readPublicPreview } from "@/lib/public-preview.functions";
import { isPreviewToken } from "@/lib/short-link";
import { PreviewPage } from "./anteprima";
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
    if (!isPreviewToken(params.id)) return { preview: null };
    return { preview: await readPublicPreview({ data: { token: params.id } }) };
  },
  staleTime: 0,
  gcTime: 0,
  validateSearch: (s: Record<string, unknown>) => ({ pg: s['pg'] === 'storia' || s['pg'] === 'menu' ? s['pg'] as 'storia' | 'menu' : undefined }),
  component: OpenPreview,
  errorComponent: Missing,
  notFoundComponent: Missing,
});

function OpenPreview() {
  const { preview } = Route.useLoaderData();
  const { id } = Route.useParams();
  const { pg } = Route.useSearch();
  const router = useRouter();
  useEffect(() => {
    const recheck = () => { void router.invalidate(); };
    const interval = setInterval(recheck, 30_000);
    window.addEventListener('focus', recheck);
    return () => { clearInterval(interval); window.removeEventListener('focus', recheck); };
  }, [router]);
  const track = useServerFn(trackPreviewOpening);
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (!preview || started.current === id) return;
    started.current = id;
    void (async () => {
      try {
        if (await track({ data: { id } })) window.__lovableEvents?.track?.("project.preview_opened", {});
      } catch { /* A tracking failure must never block the public preview. */ }
    })();
  }, [id, preview, track]);
  return preview ? <PreviewPage encoded={preview} pg={pg} publicId={id} /> : <Missing />;
}

function Missing() {
  return <div className="flex min-h-screen items-center justify-center p-6 text-center text-muted-foreground">Anteprima non trovata o non più disponibile.</div>;
}
