import { streamResponse } from '@lovable.dev/ai-gateway';
import { AI_CONTENT_JSON_SCHEMA, aiContentSchema, type AiContent } from './ai-content';

const TARGET: Record<string, string> = {
  'Ristoranti & Pizzerie': 'famiglie, coppie e gruppi di amici della zona e turisti in cerca di dove mangiare',
  Bar: 'residenti, lavoratori della zona e chi cerca colazione o aperitivo',
  'Parrucchieri & Barbieri': 'clienti della zona che vogliono un taglio curato senza attese',
  'Centri Estetici': 'persone della zona che cercano trattamenti di qualità e un momento per sé',
  Dentisti: 'famiglie e adulti della zona che cercano cure affidabili e senza ansia',
  Palestre: 'persone della zona che vogliono allenarsi con costanza e seguite bene',
  Idraulici: 'famiglie, condomini e negozi della zona con un guasto da risolvere in fretta',
  'Meccanici & Carrozzerie': 'automobilisti della zona che vogliono un meccanico onesto e puntuale',
};

// The owner's creative brief, filled in for each business (brand, sector, target).
const brief = (name: string, category: string, city: string) => `Agisci come un Principal Product Designer e Creative Director di un'agenzia pluripremiata (livello Awwwards / Stripe / Linear). Scrivi i testi di una landing page di fascia ultra-premium per "${name}", un'attività nel settore ${category} a ${city}, rivolta a ${TARGET[category] ?? 'clienti della zona'}.
Tono: minimalismo editoriale di lusso, ultra-pulito, autorevole; ogni parola intenzionale. Italiano naturale, orientato ai benefici, senza cliché di marketing ("rivoluzionario", "leader di settore", "soluzioni a 360 gradi", "eccellenza", "passione").
headline: diretta al risultato per il cliente, massimo 8 parole, zero frasi fatte. subheadline: una frase chiara sul valore unico di questa attività a ${city}. steps: 3 passi sequenziali "Come funziona" (titolo breve + una frase) per diventare cliente. Niente Lorem Ipsum: testi realistici e coerenti con il settore.`;

const SECTOR_HINT: Record<string, string> = {
  'Ristoranti & Pizzerie': 'piatti e pizze con specialità tipiche della città e della regione, prezzi realistici in euro per la zona',
  Bar: 'colazioni, caffetteria, aperitivi e prodotti tipici locali con prezzi da bar',
  'Parrucchieri & Barbieri': 'tagli, colore, piega, barba con prezzi "da X€"',
  'Centri Estetici': 'trattamenti viso, corpo, unghie, epilazione con durata e prezzi "da X€"',
  Dentisti: 'prestazioni odontoiatriche (igiene, otturazioni, impianti, ortodonzia) con "su richiesta" o "da X€"',
  Palestre: 'corsi, abbonamenti mensili e personal training con prezzi realistici',
  Idraulici: 'interventi precisi (perdite, caldaie, scarichi, sanitari) con "da X€" o "su preventivo"',
  'Meccanici & Carrozzerie': 'tagliandi, freni, gomme, diagnosi, carrozzeria con "da X€" o "su preventivo"',
};

export async function writeContent(d: { name: string; category: string; city: string; address?: string | undefined }): Promise<AiContent> {
  const stream = await streamResponse({
    model: 'openai/gpt-6.1-sol',
    instructions: `${brief(d.name, d.category, d.city)}\n\nSei anche un copywriter italiano che scrive la bozza del sito di una piccola attività locale. Scrivi in italiano naturale, caldo e concreto, specifico per il nome, il tipo di attività e la città (specialità e usanze locali). Dai a ogni attività una voce propria: evita slogan e formule generiche riutilizzabili. Non inventare premi, anni di fondazione, nomi di persone, recensioni o numeri verificabili. Contenuti per settore: ${SECTOR_HINT[d.category] ?? 'servizi tipici del settore con prezzi indicativi'}. menuTitle: 1-2 parole (es. "Menu", "Trattamenti", "Servizi"). menu: 3 sezioni (titoli brevi) da 2-4 voci. tagline max 12 parole. services: 3 punti forti brevi. timeline: 3 tappe della storia senza date. faq: 3-4 domande pratiche che eliminano le obiezioni principali. Mai testimonianze, nomi di clienti o numeri inventati.`,
    input: `Attività: ${d.name}\nCategoria: ${d.category}\nCittà: ${d.city}${d.address ? `\nIndirizzo: ${d.address}` : ''}`,
    text: { format: { type: 'json_schema', name: 'site_content', schema: AI_CONTENT_JSON_SCHEMA, strict: true } },
  });
  let out = '';
  for await (const ev of stream) if (ev.type === 'response.output_text.delta') out += ev.delta;
  return aiContentSchema.parse(JSON.parse(out));
}
