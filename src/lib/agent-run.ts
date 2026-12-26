// Rules of the "Avvia agenti" run: a first-contact draft is proposed only for a lead whose
// preview passed BOTH checks (texts reviewed, page rendering fine), so the emailed link is never
// a page with unreviewed copy, leftover template text or a broken layout.

export interface PreviewChecks {
  /** The text review ran and its corrected texts were saved on the lead. */
  copy: boolean;
  /** The public preview loads, fits phone and desktop and shows no leftover or broken content. */
  layout: boolean;
}

export function draftAllowed(
  lead: { emails?: readonly string[] | undefined; website?: string | null | undefined },
  checks: PreviewChecks,
): boolean {
  return !!lead.emails?.length && !lead.website && checks.copy && checks.layout;
}

const LEFTOVERS: [RegExp, string][] = [
  [/lorem ipsum/i, "testo di esempio"],
  [/\{\{[^}]*\}\}|\$\{[^}]*\}/, "segnaposto non compilato"],
  [/\[(?:nome|città|citta|attività|attivita|telefono|indirizzo|email)[^\]]*\]/i, "segnaposto non compilato"],
  [/(?:^|[\s:>(])(?:undefined|null|NaN|\[object Object\])(?=$|[\s.,;:!?)<])/, "valore mancante"],
];

/** Names what is visibly wrong in the rendered preview text, or null when nothing is. */
export function previewTextProblem(text: string): string | null {
  for (const [pattern, reason] of LEFTOVERS) if (pattern.test(text)) return reason;
  return null;
}
