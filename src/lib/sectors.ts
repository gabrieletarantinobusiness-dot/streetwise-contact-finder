import type { PreviewDesignId } from "./preview-custom";

/** Fine-grained business sector: its own colors, preferred layouts and wording, so each category looks different. */
export type Sector = {
  id: string;
  palette: { primary: string; accent: string };
  designs: PreviewDesignId[];
  tagline: string;
  services: string[];
  cta: string;
};

const S = (id: string, test: RegExp, primary: string, accent: string, designs: PreviewDesignId[], tagline: string, services: string[], cta: string) =>
  ({ test, sector: { id, palette: { primary, accent }, designs, tagline, services, cta } });

const SECTORS = [
  S("pizzeria", /pizz/i, "oklch(0.58 0.2 30)", "oklch(0.8 0.14 90)", ["poster", "immersive"], "Impasto lento, forno caldo, pizza come si deve.", ["Pizze della casa", "Asporto e consegna", "Tavoli per gruppi"], "Ordina o prenota"),
  S("bar", /\bbar\b|caff|pasticc|gelat|bistrot/i, "oklch(0.52 0.1 55)", "oklch(0.84 0.09 75)", ["split", "productDark"], "Il tuo caffè, la tua pausa, ogni giorno.", ["Colazioni", "Aperitivi", "Dolci e gelati"], "Passa a trovarci"),
  S("ristorante", /ristorant|trattoria|osteria|pub\b|sushi|braceria|enoteca/i, "oklch(0.5 0.13 25)", "oklch(0.82 0.1 80)", ["editorial", "immersive"], "Cucina vera, ingredienti scelti, tavola apparecchiata.", ["Menu della casa", "Prenotazione tavoli", "Eventi e cene di gruppo"], "Prenota un tavolo"),
  S("barbiere", /barbier/i, "oklch(0.42 0.06 250)", "oklch(0.78 0.12 70)", ["poster", "split"], "Taglio preciso, barba curata, niente attese.", ["Taglio uomo", "Barba e rasatura", "Trattamenti viso"], "Prenota il taglio"),
  S("parrucchiere", /parrucch|hair/i, "oklch(0.58 0.15 10)", "oklch(0.86 0.06 40)", ["split", "editorial"], "Capelli che ti somigliano, da chi sa ascoltarti.", ["Taglio e piega", "Colore e schiariture", "Trattamenti ristrutturanti"], "Prenota un appuntamento"),
  S("estetica", /estetic|beauty|unghie|nail|spa\b|benessere/i, "oklch(0.6 0.09 150)", "oklch(0.88 0.05 60)", ["immersive", "editorial"], "Un'ora tutta per te, fatta con cura.", ["Trattamenti viso", "Mani e piedi", "Massaggi e corpo"], "Prenota il trattamento"),
  S("dentista", /dentist|odontoi/i, "oklch(0.55 0.12 230)", "oklch(0.88 0.06 200)", ["split", "product"], "Sorrisi sani, cure spiegate con chiarezza.", ["Prima visita e controllo", "Igiene e sbiancamento", "Implantologia e ortodonzia"], "Prenota la prima visita"),
  S("medico", /medic|clinic|fisioterap|osteopat|psicolog|nutrizion|veterinar/i, "oklch(0.56 0.11 190)", "oklch(0.87 0.07 160)", ["product", "split"], "Professionalità, ascolto e tempi certi.", ["Visite e consulenze", "Percorsi personalizzati", "Controlli periodici"], "Richiedi una visita"),
  S("palestra", /palestr|fitness|yoga|pilates|crossfit|danza/i, "oklch(0.6 0.19 40)", "oklch(0.85 0.17 120)", ["poster", "immersive"], "Allenati con un piano, non a caso.", ["Sala attrezzi", "Corsi di gruppo", "Personal trainer"], "Prova gratis una lezione"),
  S("studio", /avvocat|commercialist|notai|consulen|agenzia|immobiliar|assicuraz|architett|geometr|studio/i, "oklch(0.38 0.05 260)", "oklch(0.8 0.08 85)", ["editorial", "product"], "Risposte chiare, consulenza seria.", ["Consulenza iniziale", "Pratiche e documenti", "Assistenza continuativa"], "Fissa una consulenza"),
  S("urgenze", /idraul|elettric|fabbr|serratur|clima|caldai|spurgh|termoidr/i, "oklch(0.55 0.17 255)", "oklch(0.84 0.17 85)", ["split", "poster"], "Chiami oggi, interveniamo subito.", ["Pronto intervento", "Riparazioni e installazioni", "Preventivo chiaro prima dei lavori"], "Chiama ora"),
  S("auto", /officin|meccanic|gommist|carrozz|autolav|elettrauto|moto/i, "oklch(0.5 0.15 25)", "oklch(0.82 0.04 250)", ["productDark", "poster"], "La tua auto in mani esperte.", ["Tagliando e revisione", "Gomme e assetto", "Diagnosi e riparazioni"], "Prenota in officina"),
  S("ospitalita", /hotel|b&b|bed and|affittacam|agriturism|ostello|albergo/i, "oklch(0.55 0.08 170)", "oklch(0.86 0.08 70)", ["immersive", "editorial"], "Dormi bene, svegliati nel posto giusto.", ["Camere e suite", "Colazione inclusa", "Consigli sulla zona"], "Verifica disponibilità"),
  S("negozio", /negozi|abbigliam|boutique|fiorai|panific|macell|alimentar|ferrament|ottic|farmac|libreri/i, "oklch(0.56 0.13 320)", "oklch(0.86 0.08 100)", ["product", "split"], "Scelta curata, consigli onesti, sotto casa.", ["Prodotti selezionati", "Ordini e prenotazioni", "Consigli in negozio"], "Vieni in negozio"),
  S("edilizia", /edil|imbianch|muratur|serrament|falegnam|giardin|pulizi|traslo|artigian/i, "oklch(0.52 0.1 60)", "oklch(0.8 0.12 140)", ["editorial", "productDark"], "Lavori fatti bene, nei tempi promessi.", ["Sopralluogo gratuito", "Lavori su misura", "Garanzia sul lavoro"], "Richiedi un sopralluogo"),
];

const DEFAULT = S("servizi", /./, "oklch(0.5 0.12 250)", "oklch(0.83 0.12 80)", ["split", "immersive"], "Un servizio serio, vicino a te.", ["Preventivi gratuiti", "Interventi in zona", "Assistenza affidabile"], "Contattaci").sector;

export function sectorFor(category: string): Sector {
  return SECTORS.find((s) => s.test.test(category))?.sector ?? DEFAULT;
}
