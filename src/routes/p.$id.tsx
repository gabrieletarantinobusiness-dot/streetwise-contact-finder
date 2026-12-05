import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/p/$id")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9]{4,16}$/.test(params.id)) return { missing: true };
    const { data } = await supabase.rpc("get_preview_link", { _id: params.id });
    if (typeof data === "string" && data) throw redirect({ to: "/anteprima", search: { d: data, pg: undefined }, replace: true });
    return { missing: true };
  },
  component: Missing,
  errorComponent: Missing,
  notFoundComponent: Missing,
});

function Missing() {
  return <div className="flex min-h-screen items-center justify-center p-6 text-center text-muted-foreground">Anteprima non trovata o non più disponibile.</div>;
}
