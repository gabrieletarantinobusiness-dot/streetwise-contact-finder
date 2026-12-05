import { useSyncExternalStore } from "react";
import type { Lead } from "./leads-data";
import { supabase } from "@/integrations/supabase/client";
import { encodePreview, previewFromLead } from "./site-preview";
import { newPreviewToken, PUBLIC_ORIGIN } from "./short-link";

export type Stage = "new" | "contacted" | "negotiation" | "won" | "lost";

export const STAGES: { id: Stage; label: string; tone: string }[] = [
  { id: "new", label: "Nuovi Lead", tone: "bg-info" },
  { id: "contacted", label: "Da Chiamare / Inviato msg", tone: "bg-warning" },
  { id: "negotiation", label: "In Trattativa (Demo)", tone: "bg-primary" },
  { id: "won", label: "Sito Venduto 🎉", tone: "bg-success" },
  { id: "lost", label: "Non Interessato", tone: "bg-muted-foreground" },
];

export interface CrmLead extends Lead {
  stage: Stage;
  notes: string;
  followUp?: string | undefined;
  value?: number | undefined;
  savedAt: string;
  // When an outreach email was sent from the CRM (browser-local, like the rest).
  emailSentAt?: string | undefined;
}

const KEY = "leadhunter-crm-v1";
let state: CrmLead[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const EMPTY: CrmLead[] = [];

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    state = [];
  }
}

function set(next: CrmLead[]) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

// Cloud sync: the browser copy is a cache; when signed in every change is
// mirrored to the user's own rows so the CRM survives browser/device changes.
let cloudUser: string | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const previewKeys = new Map<string, { id: string; token: string }>();
function linkKey(uid: string, leadId: string) {
  const key = `${uid}:${leadId}`;
  const existing = previewKeys.get(key);
  if (existing) return existing;
  const created = { id: newPreviewToken(), token: newPreviewToken() };
  previewKeys.set(key, created);
  return created;
}

async function cloud() {
  return supabase;
}

async function syncLead(id: string, uid: string) {
    const lead = state.find((l) => l.id === id);
    const sb = await cloud();
    const { error } = lead
      ? await sb.from("crm_leads").upsert({ user_id: uid, lead_id: id, data: lead as never, updated_at: new Date().toISOString() })
      : await sb.from("crm_leads").delete().eq("user_id", uid).eq("lead_id", id);
    if (error) console.error("CRM cloud sync failed", error);
    const key = linkKey(uid, id);
    let link;
    if (lead) {
      const values = { id: key.id, user_id: uid, lead_id: id, data: encodePreview(previewFromLead(lead)), updated_at: new Date().toISOString() };
      link = await sb.from("preview_links").upsert({ ...values, access_token: key.token }, { ignoreDuplicates: true });
      if (!link.error) link = await sb.from("preview_links").update({ data: values.data, updated_at: values.updated_at }).eq('id', key.id).eq('user_id', uid);
    } else link = await sb.from("preview_links").delete().eq("user_id", uid).eq("lead_id", id);
    if (link.error) console.error("Preview link sync failed", link.error);
    if (!lead && !link.error) previewKeys.delete(`${uid}:${id}`);
}

function pushLead(id: string) {
  if (!cloudUser) return;
  const uid = cloudUser;
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(() => {
    timers.delete(id);
    void syncLead(id, uid);
  }, 600));
}

/** Writes the latest lead content before its public short link is opened. */
export async function flushCrmLead(id: string) {
  if (!cloudUser) return;
  const uid = cloudUser;
  clearTimeout(timers.get(id));
  timers.delete(id);
  await syncLead(id, uid);
}

export async function syncCrmUser(userId: string | null) {
  load();
  if (userId === cloudUser) return;
  cloudUser = userId;
  if (!userId) return;
  const sb = await cloud();
  const { data, error } = await sb.from("crm_leads").select("lead_id, data").eq("user_id", userId);
  if (error || cloudUser !== userId) { if (error) console.error(error); return; }
  const remote = (data ?? []).map((r) => r.data as unknown as CrmLead);
  const { data: links, error: linkError } = await sb.from("preview_links").select("id,lead_id,access_token").eq("user_id", userId).order("id").limit(1000);
  if (linkError || cloudUser !== userId) return;
  for (const link of links ?? []) previewKeys.set(`${userId}:${link.lead_id}`, { id: link.id, token: link.access_token });
  const remoteIds = new Set(remote.map((l) => l.id));
  const localOnly = state.filter((l) => !remoteIds.has(l.id));
  set([...localOnly, ...remote].sort((a, b) => b.savedAt.localeCompare(a.savedAt)));
  state.forEach((l) => pushLead(l.id)); // also refreshes each short preview link
}

/** Short public link when signed in (synced to the cloud), otherwise the long self-contained one. */
export function previewLink(l: Lead, userId: string | null = cloudUser) {
  if (userId) return `${PUBLIC_ORIGIN}/p/${linkKey(userId, l.id).token}`;
  return `${window.location.origin}/anteprima?d=${encodePreview(previewFromLead(l))}`;
}

export const crm = {
  isSaved: (id: string) => state.some((l) => l.id === id),
  add(lead: Lead) {
    load();
    if (state.some((l) => l.id === lead.id)) return false;
    set([{ ...lead, stage: "new", notes: "", savedAt: new Date().toISOString() }, ...state]);
    pushLead(lead.id);
    return true;
  },
  update(id: string, patch: Partial<CrmLead>) {
    set(state.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    pushLead(id);
  },
  remove(id: string) {
    set(state.filter((l) => l.id !== id));
    pushLead(id);
  },
};

export function useCrm(): CrmLead[] {
  return useSyncExternalStore(
    (cb) => {
      load();
      listeners.add(cb);
      cb();
      return () => listeners.delete(cb);
    },
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
}

export function exportCsv(leads: CrmLead[]) {
  const head = ["Nome", "Categoria", "Indirizzo", "Telefono", "Sito", "Valutazione", "Recensioni", "Stato", "Valore €", "Follow-up", "Note", "Email", "Altri telefoni", "Facebook", "Instagram", "Fonti contatti"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = leads.map((l) =>
    [l.name, l.category, l.address, l.phone, l.website, l.rating, l.reviews, STAGES.find((s) => s.id === l.stage)?.label, l.value, l.followUp, l.notes, l.emails?.join(', '), l.extraPhones?.join(', '), l.facebook, l.instagram, l.contactSources?.join(', ')].map(esc).join(";"),
  );
  const blob = new Blob(["\ufeff" + [head.map(esc).join(";"), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `lead-crm-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// One row per email, only for businesses with no website.
export function emailsCsv(leads: Lead[]): Blob {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = leads.filter((l) => !l.website).flatMap((l) =>
    (l.emails ?? []).map((e) => [e, l.name, l.category, l.city, l.address, l.phone, l.owner].map(esc).join(";")));
  const head = ["Email", "Nome", "Categoria", "Città", "Indirizzo", "Telefono", "Titolare"].map(esc).join(";");
  return new Blob(["\ufeff" + [head, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
}
