import { Eye, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";
import type { PreviewViewStats } from "@/lib/preview-views";

export function PreviewViewsBadge({ stats }: { stats: PreviewViewStats | undefined }) {
  if (!stats) return null;
  const last = stats.last_viewed_at ? new Date(stats.last_viewed_at) : null;
  return (
    <div className={`mt-2 flex flex-wrap items-center gap-1 text-xs ${stats.views_count ? "text-success" : "text-muted-foreground"}`} title={last ? `Ultima apertura: ${last.toLocaleString("it-IT")}${stats.first_viewed_at ? ` · Prima: ${new Date(stats.first_viewed_at).toLocaleString("it-IT")}` : ""}` : undefined}>
      {stats.views_count ? <Eye className="h-3.5 w-3.5 shrink-0" /> : <Clock className="h-3.5 w-3.5 shrink-0" />}
      <span>{stats.views_count ? `Anteprima aperta ${stats.views_count} ${stats.views_count === 1 ? "volta" : "volte"}` : "Link creato · non ancora aperto"}</span>
      {last && <span>· {formatDistanceToNow(last, { addSuffix: true, locale: it })}</span>}
    </div>
  );
}