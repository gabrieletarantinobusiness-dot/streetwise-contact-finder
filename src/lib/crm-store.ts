import { useSyncExternalStore } from "react";
import type { Lead } from "./leads-data";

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

export const crm = {
  isSaved: (id: string) => state.some((l) => l.id === id),
  add(lead: Lead) {
    load();
    if (state.some((l) => l.id === lead.id)) return false;
    set([{ ...lead, stage: "new", notes: "", savedAt: new Date().toISOString() }, ...state]);
    return true;
  },
  update(id: string, patch: Partial<CrmLead>) {
    set(state.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  },
  remove(id: string) {
    set(state.filter((l) => l.id !== id));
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
