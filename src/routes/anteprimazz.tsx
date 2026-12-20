import { createFileRoute } from "@tanstack/react-router";
import { PreviewPage } from "./anteprima";
export const Route = createFileRoute("/anteprimazz")({
  validateSearch: (s: Record<string, unknown>) => ({ d: typeof s["d"] === "string" ? s["d"] : "" }),
  component: () => <PreviewPage encoded={Route.useSearch().d} />,
});
