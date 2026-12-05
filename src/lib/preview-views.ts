export interface PreviewViewStats {
  views_count: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
}

export function recentPreviewFirst<T extends { id: string }>(leads: T[], stats: Record<string, PreviewViewStats>): T[] {
  const time = (id: string) => {
    const date = stats[id]?.last_viewed_at;
    return date ? Date.parse(date) || 0 : 0;
  };
  return [...leads].sort((a, b) => time(b.id) - time(a.id));
}