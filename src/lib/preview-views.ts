export interface PreviewViewStats {
  views_count: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
}

/** Stable across reloads in this tab, different for each preview. No visitor identity. */
export function previewVisitId(id: string, storage: Pick<Storage, "getItem" | "setItem">): string {
  const key = `leadhunter:preview-visit:${id}`;
  try {
    const saved = storage.getItem(key);
    if (saved && /^[a-f0-9-]{36}$/i.test(saved)) return saved;
  } catch { /* Storage can be disabled in private browsers. */ }
  const token = crypto.randomUUID();
  try { storage.setItem(key, token); } catch { /* Tracking still works for this opening. */ }
  return token;
}

export function recentPreviewFirst<T extends { id: string }>(leads: T[], stats: Record<string, PreviewViewStats>): T[] {
  const time = (id: string) => {
    const date = stats[id]?.last_viewed_at;
    return date ? Date.parse(date) || 0 : 0;
  };
  return [...leads].sort((a, b) => time(b.id) - time(a.id));
}