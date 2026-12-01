import type { Lead } from "./leads-data";

// 20 structurally different WhatsApp openers. Each lead gets a stable variant
// (hash of its id) so consecutive leads receive different texts; the cycle
// repeats only every 20 leads. Small greeting/closing pools add extra variety.
type Ctx = { n: string; c: string; cat: string; r: number; s: string; hi: string; who: string };

const GREETINGS = ["Buongiorno", "Salve", "Ciao", "Buonasera", "Gentile staff di"];
const CLOSINGS = ["Fatemi sapere 🙂", "Grazie e buon lavoro!", "Un saluto!", "A presto!", "Buona giornata!"];

export const VARIANTS: ((x: Ctx) => string)[] = [
  (x) => `${x.hi} ${x.n}! Ho visto le vostre ${x.r} recensioni su Google, davvero ottime. Mi chiedevo: avete mai pensato a un sito web? Ve ne preparo un'anteprima gratis, senza impegno.`,
  (x) => `${x.hi}${x.who}, cercando "${x.cat} a ${x.c}" su Google vi ho trovati, ma senza sito. Chi ce l'ha di solito si prende i clienti nuovi. Vi va di vedere una bozza gratuita del vostro?`,
  (x) => `${x.hi} ${x.n}, domanda veloce: quante volte al giorno vi chiamano solo per chiedere orari o indirizzo? Un sito semplice risolve questo. Ve lo mostro con un'anteprima gratuita?`,
  (x) => `${x.hi}! Sono un web designer di zona. ${x.n} merita di essere vista online con foto e informazioni chiare: posso prepararvi una pagina di prova gratuitamente?`,
  (x) => `${x.hi}${x.who}, ho già buttato giù un'idea di sito per ${x.n} 😊 Ve la posso mandare qui? Nessun costo per guardarla.`,
  (x) => `${x.hi} ${x.n}, i turisti e chi passa a ${x.c} spesso cercano su Google prima di scegliere. Con ${x.s} stelle meritate un sito che vi faccia scegliere. Vi interessa un'anteprima?`,
  (x) => `Ehi ${x.n}! Lavoro con attività di ${x.c} per farle trovare online. Ho notato che non avete un sito: se volete vi faccio vedere come potrebbe essere, gratis.`,
  (x) => `${x.hi}${x.who}, mi presento: realizzo siti web per piccole attività. Per ${x.n} avrei in mente qualcosa di semplice ed efficace. Posso inviarvi una proposta visiva senza impegno?`,
  (x) => `${x.hi} ${x.n}, ho notato che su Google mancano un menù/listino e delle foto vostre. Un sito con queste cose aumenta le chiamate. Vi preparo una demo gratuita?`,
  (x) => `${x.hi}! ${x.r} persone hanno lasciato una recensione a ${x.n}: segno che lavorate bene. Peccato che online manchi un sito che lo racconti. Vi mostro un'idea?`,
  (x) => `${x.hi}${x.who}, una curiosità: chi vi trova su Google dove guarda per sapere di più? Senza sito si perde qualcuno per strada. Vi faccio vedere una soluzione gratis?`,
  (x) => `${x.hi} ${x.n}, scrivo perché ho una proposta per ${x.cat} come voi a ${x.c}: un sito pronto in pochi giorni, con anteprima gratuita prima di decidere. Vi interessa?`,
  (x) => `${x.hi}! Passavo dalla vostra scheda Google: ${x.s}★, complimenti. Vi andrebbe di avere anche un sito dove i clienti prenotano o vi scrivono direttamente?`,
  (x) => `${x.hi}${x.who}, vi rubo 10 secondi: preparo siti per attività di ${x.c} e ne ho fatto uno di prova pensando a ${x.n}. Volete darci un'occhiata?`,
  (x) => `${x.hi} ${x.n}, i vostri concorrenti in zona con un sito compaiono prima su Google. Vorrei aiutarvi a recuperare terreno: posso mostrarvi un'anteprima gratuita?`,
  (x) => `${x.hi}! Non vendo pubblicità né abbonamenti strani 😄 Faccio siti web semplici per attività come ${x.n}. Se vi va vi mando un esempio fatto per voi.`,
  (x) => `${x.hi}${x.who}, ho visto che ${x.n} ha già una buona reputazione a ${x.c}. Un sito con orari, foto e WhatsApp diretto la renderebbe ancora più forte. Ne parliamo?`,
  (x) => `${x.hi} ${x.n}, sto preparando alcune anteprime gratuite di siti per ${x.cat} di ${x.c} questa settimana. Volete che ne faccia una anche per voi?`,
  (x) => `${x.hi}! Mi occupo di presenza online per piccole attività. Per ${x.n} vedo un'ottima occasione: tanti vi cercano, ma non trovano un sito. Vi mando una proposta?`,
  (x) => `${x.hi}${x.who}, breve e senza giri di parole: vi creo il sito di ${x.n}, prima ve lo faccio vedere gratis e decidete voi. Posso mandarvi la bozza?`,
];

const hash = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

export function variantIndex(l: Pick<Lead, "id" | "messageVariant">) {
  return l.messageVariant ?? hash(l.id) % VARIANTS.length;
}

export function personalizedMessage(l: Lead, variant = variantIndex(l)) {
  const h = hash(l.id + variant);
  const owner = l.owner?.split(" ")[0];
  const x: Ctx = {
    n: l.name, c: l.city, cat: l.category.toLowerCase(), r: l.reviews,
    s: l.rating.toLocaleString("it-IT"),
    hi: GREETINGS[h % GREETINGS.length] ?? "Buongiorno",
    who: owner ? ` ${owner}` : "",
  };
  const v = ((variant % VARIANTS.length) + VARIANTS.length) % VARIANTS.length;
  const neutral = [2, 3, 4, 7, 11, 13, 15, 17, 19];
  const template = VARIANTS[l.source === "osm" ? (neutral[v % neutral.length] ?? 3) : v];
  return `${template?.(x) ?? `${x.hi} ${x.n}, posso mostrarvi una bozza gratuita del vostro sito?`} ${CLOSINGS[(h >>> 3) % CLOSINGS.length] ?? "Un saluto!"}`;
}
