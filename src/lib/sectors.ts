import type { PreviewDesignId } from "./preview-custom";

/** Fine-grained business sector: its own colors, preferred layouts and wording, so each category looks different. */
export type Sector = {
  id: string;
  palette: { primary: string; accent: string };
  designs: PreviewDesignId[];
  tagline: string;
  services: string[];
  cta: string;
  /** What the venue is called in section titles ("Il locale", "L'officina"). */
  place: string;
  /** Ends the sentence "<name> è il posto dove …". */
  statement: string;
  /** Services heading and one description per sector service. */
  head: string;
  details: string[];
  /** Order and style of the inner sections. */
  flow: SectorFlow;
  /** Shows a call band right under the hero (emergency trades). */
  callFirst?: boolean;
};

export type SectorFlow = "menu" | "showcase" | "trust";
export type SectionId = "statement" | "story" | "carousel" | "pitch" | "services" | "horizontal" | "steps" | "perks" | "menu" | "reviews" | "mosaic" | "hours" | "faq" | "contacts";

/** Section order per flow. The lost-customers pitch always sits right between the story and the services. */
export const FLOWS: Record<SectorFlow, SectionId[]> = {
  menu: ["statement", "menu", "story", "pitch", "services", "steps", "horizontal", "reviews", "carousel", "hours", "faq", "contacts"],
  showcase: ["statement", "carousel", "story", "pitch", "services", "steps", "perks", "menu", "reviews", "mosaic", "hours", "faq", "contacts"],
  trust: ["perks", "story", "pitch", "services", "steps", "horizontal", "reviews", "menu", "mosaic", "hours", "faq", "contacts"],
};

type Extra = Pick<Sector, "place" | "statement" | "head" | "details" | "flow" | "callFirst">;

const S = (id: string, test: RegExp, primary: string, accent: string, designs: PreviewDesignId[], tagline: string, services: string[], cta: string, extra: Extra) =>
  ({ test, sector: { id, palette: { primary, accent }, designs, tagline, services, cta, ...extra } });

const SECTORS = [
  S("pizzeria", /pizz/i, "oklch(0.58 0.2 30)", "oklch(0.8 0.14 90)", ["poster", "immersive", "editorial"], "Impasto lento, forno caldo, pizza come si deve.", ["Pizze della casa", "Asporto e consegna", "Tavoli per gruppi"], "Ordina o prenota", { place: "Il locale", statement: "la pizza arriva al tavolo calda, leggera e fatta al momento", head: "Dal forno al tavolo", details: ["Le classiche e le speciali della casa, preparate al momento.", "Chiami, ordini e passi a ritirare, oppure te la portiamo noi.", "Compleanni, squadre e tavolate: dicci quanti siete e pensiamo noi ai posti."], flow: "menu" }),
  S("bar", /\bbar\b|caff|pasticc|gelat|bistrot/i, "oklch(0.52 0.1 55)", "oklch(0.84 0.09 75)", ["split", "productDark", "editorial"], "Il tuo caffè, la tua pausa, ogni giorno.", ["Colazioni", "Aperitivi", "Dolci e gelati"], "Passa a trovarci", { place: "Il locale", statement: "la pausa è fatta bene, dal primo caffè all'aperitivo", head: "La giornata al banco", details: ["Caffè, cornetti e qualcosa di salato per partire bene.", "Un bicchiere e qualcosa da stuzzicare a fine giornata.", "Il dolce giusto, da gustare qui o da portare via."], flow: "menu" }),
  S("ristorante", /ristorant|trattoria|osteria|pub\b|sushi|braceria|enoteca/i, "oklch(0.5 0.13 25)", "oklch(0.82 0.1 80)", ["editorial", "immersive"], "Cucina vera, ingredienti scelti, tavola apparecchiata.", ["Menu della casa", "Prenotazione tavoli", "Eventi e cene di gruppo"], "Prenota un tavolo", { place: "La sala", statement: "ci si siede con calma e si mangia come si deve", head: "A tavola da noi", details: ["I piatti che ci rappresentano, cucinati al momento.", "Scrivici giorno, ora e numero di persone: ti confermiamo il tavolo.", "Feste, cene aziendali e ricorrenze: costruiamo insieme il menu."], flow: "menu" }),
  S("barbiere", /barbier/i, "oklch(0.42 0.06 250)", "oklch(0.78 0.12 70)", ["poster", "split", "editorial"], "Taglio preciso, barba curata, niente attese.", ["Taglio uomo", "Barba e rasatura", "Trattamenti viso"], "Prenota il taglio", { place: "Il salone", statement: "esci con il taglio in ordine, senza perdere la mattinata", head: "Cosa facciamo in poltrona", details: ["Forbice o macchinetta, sfumature pulite e rifinitura.", "Regolazione, contorni e rasatura tradizionale.", "Pulizia e cura della pelle dopo la rasatura."], flow: "showcase" }),
  S("parrucchiere", /parrucch|hair/i, "oklch(0.58 0.15 10)", "oklch(0.86 0.06 40)", ["split", "editorial"], "Capelli che ti somigliano, da chi sa ascoltarti.", ["Taglio e piega", "Colore e schiariture", "Trattamenti ristrutturanti"], "Prenota un appuntamento", { place: "Il salone", statement: "si parte da come sei tu, non da una foto su una rivista", head: "Cosa facciamo per i tuoi capelli", details: ["Un taglio pensato sul tuo viso e una piega che dura.", "Dalla copertura dei bianchi alle schiariture più naturali.", "Per capelli stressati che hanno bisogno di ritrovare forza."], flow: "showcase" }),
  S("estetica", /estetic|beauty|unghie|nail|spa\b|benessere/i, "oklch(0.6 0.09 150)", "oklch(0.88 0.05 60)", ["immersive", "editorial"], "Un'ora tutta per te, fatta con cura.", ["Trattamenti viso", "Mani e piedi", "Massaggi e corpo"], "Prenota un trattamento", { place: "Il centro", statement: "ti prendi un'ora per te e la senti addosso per giorni", head: "I trattamenti", details: ["Pulizia, idratazione e trattamenti mirati per la tua pelle.", "Manicure, pedicure e smalto curato nei dettagli.", "Per sciogliere le tensioni e prenderti cura del corpo."], flow: "showcase" }),
  S("dentista", /dentist|odontoi/i, "oklch(0.55 0.12 230)", "oklch(0.88 0.06 200)", ["split", "product", "editorial"], "Sorrisi sani, cure spiegate con chiarezza.", ["Prima visita e controllo", "Igiene e sbiancamento", "Implantologia e ortodonzia"], "Prenota una visita", { place: "Lo studio", statement: "ti spiegano tutto prima di iniziare, senza fretta", head: "Le cure che offriamo", details: ["Guardiamo insieme la situazione e ti spieghiamo cosa serve davvero.", "Per denti puliti e un sorriso più luminoso.", "Soluzioni durature, con tempi e costi chiari fin dall'inizio."], flow: "trust" }),
  S("nutrizionista", /nutrizion|dietolog|dietist|nutritionist|dietitian/i, "oklch(0.49 0.1 160)", "oklch(0.88 0.06 100)", ["editorial", "split"], "Alimentazione e abitudini, un percorso da costruire insieme.", ["Consulenza nutrizionale", "Piano alimentare personalizzato", "Incontri di controllo"], "Prenota prima visita", { place: "Lo studio", statement: "puoi parlare delle tue abitudini e dei tuoi obiettivi", head: "Il percorso nutrizionale", details: ["Un incontro per conoscere abitudini, esigenze e obiettivi.", "Un percorso alimentare da definire con il professionista.", "Appuntamenti per confrontarsi sui progressi e adattare il percorso."], flow: "trust" }),
  S("medico", /medic|clinic|fisioterap|osteopat|psicolog|nutrizion|veterinar/i, "oklch(0.56 0.11 190)", "oklch(0.87 0.07 160)", ["product", "split", "editorial"], "Professionalità, ascolto e tempi certi.", ["Visite e consulenze", "Percorsi personalizzati", "Controlli periodici"], "Richiedi una visita", { place: "Lo studio", statement: "vieni ascoltato prima di tutto", head: "Come possiamo aiutarti", details: ["Un primo incontro per capire il problema e da dove partire.", "Un piano costruito sulla tua situazione, passo dopo passo.", "Per verificare i risultati e adattare il percorso nel tempo."], flow: "trust" }),
  S("palestra", /palestr|fitness|yoga|pilates|crossfit|danza/i, "oklch(0.6 0.19 40)", "oklch(0.85 0.17 120)", ["poster", "immersive", "editorial"], "Allenati con un piano, non a caso.", ["Sala attrezzi", "Corsi di gruppo", "Personal trainer"], "Prenota una prova gratuita", { place: "La sala", statement: "ci si allena con un obiettivo e qualcuno che ti segue", head: "Come ti alleni da noi", details: ["Pesi, macchine e spazio per allenarti con i tuoi tempi.", "Lezioni guidate per allenarsi insieme e restare costanti.", "Un programma su misura e qualcuno che ti corregge."], flow: "showcase" }),
  S("studio", /avvocat|commercialist|notai|consulen|agenzia|immobiliar|assicuraz|architett|geometr|studio/i, "oklch(0.38 0.05 260)", "oklch(0.8 0.08 85)", ["editorial", "product"], "Risposte chiare, consulenza seria.", ["Consulenza iniziale", "Pratiche e documenti", "Assistenza continuativa"], "Fissa una consulenza", { place: "Lo studio", statement: "le risposte arrivano chiare, senza giri di parole", head: "Di cosa ci occupiamo", details: ["Un primo colloquio per inquadrare la situazione.", "Seguiamo noi carte, scadenze e passaggi.", "Un riferimento stabile a cui rivolgerti quando serve."], flow: "trust" }),
  S("urgenze", /idraul|elettric|fabbr|serratur|clima|caldai|spurgh|termoidr/i, "oklch(0.55 0.17 255)", "oklch(0.84 0.17 85)", ["split", "poster", "editorial"], "Chiami oggi, interveniamo subito.", ["Pronto intervento", "Riparazioni e installazioni", "Preventivo chiaro prima dei lavori"], "Chiama ora", { place: "I nostri interventi", statement: "chiami, spieghi il problema e sai subito cosa succede", head: "Per cosa puoi chiamarci", details: ["Per i guasti che non possono aspettare: chiama e spiegaci il problema.", "Dal piccolo guasto al nuovo impianto, lavoro fatto a regola d'arte.", "Sai quanto spendi prima che iniziamo."], flow: "trust", callFirst: true }),
  S("auto", /officin|meccanic|gommist|carrozz|autolav|elettrauto|moto/i, "oklch(0.5 0.15 25)", "oklch(0.82 0.04 250)", ["productDark", "poster", "editorial"], "La tua auto in mani esperte.", ["Tagliando e revisione", "Gomme e assetto", "Diagnosi e riparazioni"], "Richiedi un preventivo", { place: "L'officina", statement: "lasci l'auto e sai sempre a che punto è il lavoro", head: "In officina", details: ["Controlli periodici per viaggiare tranquilli.", "Cambio gomme, equilibratura e convergenza.", "Troviamo il problema e ti diciamo cosa serve prima di intervenire."], flow: "trust" }),
  S("ospitalita", /hotel|b&b|bed and|affittacam|agriturism|ostello|albergo/i, "oklch(0.55 0.08 170)", "oklch(0.86 0.08 70)", ["immersive", "editorial"], "Dormi bene, svegliati nel posto giusto.", ["Camere e suite", "Colazione inclusa", "Consigli sulla zona"], "Verifica disponibilità", { place: "La struttura", statement: "arrivi, posi la valigia e ti senti a casa", head: "Il tuo soggiorno", details: ["Stanze curate per riposare davvero.", "La giornata inizia a tavola, con calma.", "Ti diciamo dove mangiare e cosa vedere nei dintorni."], flow: "showcase" }),
  S("negozio", /negozi|abbigliam|boutique|fiorai|panific|macell|alimentar|ferrament|ottic|farmac|libreri/i, "oklch(0.56 0.13 320)", "oklch(0.86 0.08 100)", ["product", "split", "editorial"], "Scelta curata, consigli onesti, sotto casa.", ["Prodotti selezionati", "Ordini e prenotazioni", "Consigli in negozio"], "Vieni in negozio", { place: "Il negozio", statement: "trovi quello che cerchi e qualcuno che ti consiglia", head: "In negozio", details: ["Scegliamo con cura cosa mettere sugli scaffali.", "Chiama o scrivi: te lo mettiamo da parte.", "Dicci cosa ti serve e ti aiutiamo a scegliere."], flow: "showcase" }),
  S("edilizia", /edil|imbianch|muratur|serrament|falegnam|giardin|pulizi|traslo|artigian/i, "oklch(0.52 0.1 60)", "oklch(0.8 0.12 140)", ["editorial", "productDark", "split"], "Lavori fatti bene, nei tempi promessi.", ["Sopralluogo gratuito", "Lavori su misura", "Garanzia sul lavoro"], "Richiedi un sopralluogo", { place: "I nostri lavori", statement: "il lavoro viene fatto bene e consegnato quando promesso", head: "Cosa realizziamo", details: ["Veniamo a vedere, misuriamo e ti diamo un'idea chiara.", "Ogni lavoro parte dalle tue esigenze e dai tuoi spazi.", "Rispondiamo di quello che facciamo, anche dopo la consegna."], flow: "trust" }),
];

const DEFAULT = S("servizi", /./, "oklch(0.5 0.12 250)", "oklch(0.83 0.12 80)", ["split", "immersive", "editorial"], "Un servizio serio, vicino a te.", ["Preventivi gratuiti", "Interventi in zona", "Assistenza affidabile"], "Contattaci", { place: "La sede", statement: "il lavoro viene fatto bene, nei tempi giusti", head: "Cosa facciamo", details: ["Ti diciamo costi e tempi prima di iniziare.", "Ci muoviamo nella tua zona.", "Ci trovi quando hai bisogno."], flow: "trust" }).sector;

export function sectorFor(category: string): Sector {
  return SECTORS.find((s) => s.test.test(category))?.sector ?? DEFAULT;
}

/** A text-only section owned by one business category (events, coverage area, team…). "{n}" and "{town}" are filled in by the page; copy never states unverified facts. */
export type InfoBlock = {
  id: string;
  nav?: string;
  eyebrow: string;
  title: string;
  text?: string;
  items: [string, string][];
  look: "cards" | "steps" | "rows" | "chips";
  action?: "book" | "call" | "social";
  /** Shows the "example to confirm together" note: the items are typical offers, not checked facts. */
  draft?: boolean;
};
export type PlanItem = SectionId | InfoBlock;
/** The owner's section list for a category: order, own blocks, headings and notes. */
export type CategoryPlan = {
  order: PlanItem[];
  titles?: Partial<Record<SectionId, [eyebrow: string, title: string]>>;
  formHint?: string;
  menuNote?: string;
  faq?: [string, string][];
};

const PLANS: Record<string, CategoryPlan> = {
  food: {
    order: ["menu", "story", "pitch", "carousel", { id: "prenota", nav: "Prenota", eyebrow: "Prenotazioni e ordini", title: "Tavolo o asporto, scegli tu", items: [["Prenota un tavolo", "Dicci giorno, ora e quante persone siete: ti confermiamo il posto."], ["Ordina d'asporto", "Chiama o scrivi il tuo ordine e passa a ritirarlo all'ora che preferisci."], ["Gruppi e ricorrenze", "Per compleanni e tavolate scrivici qualche giorno prima."]], look: "cards", action: "book" }, "hours", "contacts"],
    titles: { carousel: ["Galleria", "I piatti e il locale"], contacts: ["Contatti e orari", "Vieni da {n}"] },
    menuNote: "Per allergeni e intolleranze chiedi al personale prima di ordinare.",
  },
  bar: {
    order: ["menu", { id: "eventi", nav: "Eventi", eyebrow: "Eventi e serate", title: "Cosa succede al bancone", text: "Il programma cambia spesso: seguici o scrivici per sapere cosa c'è questa settimana.", items: [["Aperitivo", "Il momento giusto per fermarsi dopo il lavoro."], ["Serate a tema", "Musica, degustazioni e appuntamenti speciali, quando in programma."], ["Feste private", "Compleanni e gruppi: chiedici disponibilità e proposta."]], look: "rows", action: "social", draft: true }, "pitch", "carousel", "hours", "contacts"],
    titles: { carousel: ["Galleria e social", "L'atmosfera del locale"], contacts: ["Dove siamo", "Passa da {n}"] },
  },
  urgenze: {
    order: ["services", { id: "zone", nav: "Zone coperte", eyebrow: "Zone coperte", title: "Interveniamo a {town} e dintorni", text: "Chiamaci e dicci dove sei: ti confermiamo subito se possiamo arrivare e in quanto tempo.", items: [["{town}", "città e quartieri"], ["Comuni vicini", "su richiesta"], ["Condomini e negozi", "interventi concordati"]], look: "chips", action: "call" }, "pitch", "perks", "reviews", "contacts"],
    titles: { perks: ["Perché sceglierci", "Chiaro prima, pulito dopo"], contacts: ["Richiesta preventivo", "Raccontaci il guasto"] },
    formHint: "Dopo l'invio puoi allegare una foto del guasto direttamente su WhatsApp.",
  },
  auto: {
    order: ["services", { id: "extra", nav: "Servizi extra", eyebrow: "Servizi extra", title: "Per non restare a piedi", items: [["Auto sostitutiva", "Chiedila quando prenoti: ti diciamo se è disponibile per quei giorni."], ["Soccorso stradale", "Se l'auto non parte, chiamaci e vediamo come recuperarla."], ["Ritiro e consegna", "Possiamo accordarci per ritirare e riportare l'auto."]], look: "cards", action: "book", draft: true }, "pitch", { id: "marchi", eyebrow: "Marchi e convenzioni", title: "Su cosa lavoriamo", items: [["Marchi trattati", "Dicci marca e modello: ti confermiamo subito se possiamo seguirla."], ["Ricambi", "Ti spieghiamo quali ricambi montiamo e perché, prima di ordinarli."], ["Sinistri e assicurazioni", "Per i danni coperti da polizza ti aiutiamo con la pratica."]], look: "rows", draft: true }, "reviews", "mosaic", "hours", "contacts"],
    titles: { mosaic: ["L'officina", "Dove lavoriamo sulla tua auto"], contacts: ["Contatti e orari", "Porta l'auto da {n}"] },
  },
  hair: {
    order: ["menu", "carousel", "pitch", { id: "team", nav: "Il team", eyebrow: "Il team", title: "Chi trovi in salone", text: "Prima di iniziare ci sediamo un minuto con te: capiamo cosa vuoi e ti diciamo cosa funziona sui tuoi capelli.", items: [["Ascolto", "Parti da un'idea, una foto o un dubbio: la mettiamo a fuoco insieme."], ["Mano ferma", "Taglio, colore e barba seguiti dall'inizio alla fine."], ["Consigli onesti", "Ti diciamo come tenere il risultato a casa, senza venderti il superfluo."]], look: "rows" }, { id: "prodotti", eyebrow: "Prodotti", title: "Cosa usiamo sui tuoi capelli", items: [["Linee professionali", "scelte per tipo di capello e di cute"], ["Colore", "chiedici cosa usiamo e come mantenerlo"], ["Da portare a casa", "ti indichiamo il prodotto giusto"]], look: "chips", draft: true }, "hours", "contacts"],
    titles: { carousel: ["Lookbook", "I lavori del salone"], contacts: ["Prenotazioni", "Prenota da {n}"] },
  },
  estetica: {
    order: ["services", { id: "tecnologie", nav: "Tecnologie", eyebrow: "Macchinari e tecnologie", title: "Strumenti che conosciamo bene", items: [["Come lavoriamo", "Ti spieghiamo quale apparecchiatura usiamo e cosa aspettarti dalla seduta."], ["Igiene", "Cabine e strumenti preparati prima di ogni appuntamento."], ["Prima consulenza", "Guardiamo insieme la pelle e scegliamo il trattamento adatto."]], look: "rows", draft: true }, "pitch", { id: "regali", nav: "Gift card", eyebrow: "Gift card e pacchetti", title: "Un regalo che si usa davvero", items: [["Gift card", "Scegli il trattamento o l'importo: la prepariamo noi."], ["Pacchetti", "Più sedute dello stesso percorso, concordate insieme."], ["Sposa ed eventi", "Un percorso che parte per tempo, in vista del giorno importante."]], look: "cards", action: "book", draft: true }, "carousel", "menu", "hours", "contacts"],
    titles: { carousel: ["Lo studio", "Le cabine e chi ti accoglie"], contacts: ["Prenotazioni", "Prenota da {n}"] },
  },
  dentista: {
    order: ["services", { id: "team", nav: "Il team", eyebrow: "Il dottore e il team", title: "Chi si prende cura di te", text: "Alla prima visita conosci chi ti seguirà e ricevi una spiegazione chiara di cosa serve e perché.", items: [["Prima visita", "Un controllo completo e il tempo per fare tutte le domande."], ["Piano di cura", "Tempi, passaggi e costi scritti prima di iniziare."], ["Chi ha paura", "Diccelo subito: procediamo con calma e ti spieghiamo ogni passaggio."]], look: "rows" }, "pitch", "carousel", "reviews", { id: "urgenze", eyebrow: "Urgenze e pagamenti", title: "Se hai dolore, chiama", items: [["Urgenze", "Chiamaci in orario di studio: cerchiamo il primo posto disponibile."], ["Convenzioni", "Chiedi in segreteria quali convenzioni sono attive."], ["Pagamenti", "Per le cure più lunghe parliamo insieme di come dilazionare."]], look: "cards", action: "call", draft: true }, "hours", "contacts"],
    titles: { carousel: ["Tecnologie e ambiente", "Lo studio, com'è davvero"], contacts: ["Contatti e orari", "Prenota da {n}"] },
  },
  nutrizionista: {
    order: [{ id: "percorsi", nav: "A chi mi rivolgo", eyebrow: "A chi mi rivolgo", title: "Si parte dalla tua situazione", items: [["Peso e abitudini", "rimettere ordine a tavola, senza diete estreme"], ["Sport", "mangiare in modo coerente con l'allenamento"], ["Gravidanza e allattamento", "quando i bisogni cambiano"], ["Intolleranze e patologie", "in accordo con il medico curante"], ["Vegetariana e vegana", "una scelta completa e ben organizzata"]], look: "chips", draft: true }, { id: "percorso", nav: "Il percorso", eyebrow: "Come funziona", title: "Tre passi, uno alla volta", items: [["Prima visita", "Parliamo di abitudini, storia e obiettivi. Niente giudizi."], ["Piano personalizzato", "Ricevi un piano costruito sulla tua giornata reale."], ["Controlli e supporto", "Ci rivediamo per capire cosa funziona e correggere il resto."]], look: "steps", action: "book" }, "pitch", "story", "faq", "reviews", "contacts"],
    titles: { story: ["Chi sono", ""], contacts: ["Prenota", "Prima visita da {n}"] },
    faq: [["Quanto dura la prima visita?", "Te lo diciamo al momento della prenotazione, così ti organizzi con calma."], ["Devo portare gli esami del sangue?", "Se ne hai di recenti portali: aiutano a inquadrare meglio la situazione."], ["Fate consulenze online?", "Scrivici: ti diciamo se e come è possibile seguirti a distanza."]],
  },
  palestra: {
    order: [{ id: "spazi", nav: "Spazi", eyebrow: "Spazi e attrezzature", title: "Dove ti alleni", items: [["Sala pesi", "Macchine e pesi liberi per lavorare con i tuoi carichi."], ["Cardio", "Per scaldarti, fare fiato o chiudere l'allenamento."], ["Area funzionale", "Spazio per corpo libero e circuiti."], ["Spogliatoi", "Per cambiarti e ripartire in ordine."]], look: "cards", draft: true }, "carousel", { id: "corsi", nav: "Corsi", eyebrow: "Orari dei corsi", title: "Trova la lezione giusta", text: "Il calendario aggiornato te lo mandiamo su richiesta: dicci cosa ti interessa e quando sei libero.", items: [["Tonificazione", "lezioni guidate"], ["Posturale e pilates", "ritmo lento"], ["Alta intensità", "per chi vuole spingere"]], look: "chips", action: "book", draft: true }, "menu", "pitch", { id: "istruttori", nav: "Istruttori", eyebrow: "Personal trainer e istruttori", title: "Qualcuno che ti segue", items: [["Scheda iniziale", "Partiamo dal tuo livello e dal tempo che hai."], ["Correzione", "Ti guardiamo mentre ti alleni e sistemiamo l'esecuzione."], ["Personal training", "Sedute individuali su appuntamento."]], look: "rows" }, "hours", "contacts"],
    titles: { carousel: ["La palestra", "Guarda gli spazi"], contacts: ["Prova gratuita", "Vieni a provare {n}"] },
  },
};

const PLAN_OF: Record<string, string> = { pizzeria: "food", ristorante: "food", bar: "bar", urgenze: "urgenze", auto: "auto", barbiere: "hair", parrucchiere: "hair", estetica: "estetica", dentista: "dentista", nutrizionista: "nutrizionista", palestra: "palestra" };

export function planFor(sector: Sector): CategoryPlan | undefined {
  const id = PLAN_OF[sector.id];
  return id ? PLANS[id] : undefined;
}

/** Sections of the page under the hero: the category's own list, or the generic flow for other sectors. */
export function sectionsFor(sector: Sector): PlanItem[] {
  return planFor(sector)?.order ?? FLOWS[sector.flow];
}
