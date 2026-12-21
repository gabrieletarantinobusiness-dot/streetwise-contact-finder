import type { Lead } from "./leads-data";
import { variantIndex } from "./messages";

// Change this one line to sign every outreach email with your own name/role.
export const EMAIL_SIGNATURE = "Gabriele Tarantino\nSviluppatore Web & Consulente Digitale";

export const EMAIL_DAILY_LIMIT = 300; // Brevo free plan: 300 emails per day.

// The mail connectors belong to the app owner: only allowlisted accounts may send.
export function requireEmailAccess(allowed: boolean) {
  if (!allowed) throw new Error("Questo account non è autorizzato a inviare email.");
}

type Ctx = { n: string; c: string; cat: string; r: number; s: string; who: string };

const hash = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// 20 different subjects + 20 different bodies: every lead gets a stable variant
// (hash of its id), so consecutive leads read different emails and the cycle
// only repeats every 20 businesses.
const SUBJECTS: ((x: Ctx) => string)[] = [
  (x) => `Un'anteprima di sito per ${x.n} (gratis)`,
  (x) => `${x.n}: ho preparato una bozza per voi`,
  (x) => `Sito per ${x.n}? Ve lo mostro prima`,
  (x) => `${x.n} — 30 secondi per vedere la vostra pagina`,
  (x) => `Una pagina vetrina per ${x.n}, da guardare gratis`,
  (x) => `${x.n}: la bozza del vostro sito è pronta`,
  (x) => `Cercavo ${x.cat} a ${x.c} e ho pensato a ${x.n}`,
  (x) => `${x.n}: un sito semplice, prima ve lo faccio vedere`,
  (x) => `Orari, foto e contatti di ${x.n} in una pagina`,
  (x) => `${x.n}: ho fatto una prova per voi (senza impegno)`,
  (x) => `Bozza gratuita del sito di ${x.n}`,
  (x) => `${x.n}: vi manca solo il sito`,
  (x) => `Un'idea per ${x.n} in 30 secondi`,
  (x) => `${x.n}: l'anteprima è pronta, guardatela gratis`,
  (x) => `Da Google a ${x.n}: una pagina in più`,
  (x) => `${x.n}: la vostra vetrina online (bozza)`,
  (x) => `${x.cat} a ${x.c}: ho pensato a ${x.n}`,
  (x) => `${x.n}: sito di prova, zero impegno`,
  (x) => `Una proposta onesta per ${x.n}`,
  (x) => `${x.n}: guardate la bozza, poi decidete`,
];

const BODIES: ((x: Ctx) => string[])[] = [
  (x) => [`Buongiorno${x.who},`, `cercando "${x.cat} a ${x.c}" su Google ho trovato ${x.n}: ${x.r} recensioni con ${x.s} stelle, ma nessun sito vostro. Ho preparato una bozza di pagina vetrina con nome, recensioni, orari e contatti: la apre in 30 secondi da telefono.`],
  (x) => [`Gentile team di ${x.n},`, `ho notato che online avete solo la scheda Google. Orari, foto e contatti restano lì, e chi non vi conosce spesso sceglie chi ha una pagina sua. Vi ho preparato una bozza gratuita, senza impegno.`],
  (x) => [`Buongiorno${x.who},`, `quante volte al giorno vi telefoni solo per chiedere orari o indirizzo? Una pagina semplice risolve quella domanda, e intanto fa vedere foto e menù a chi vi cerca. Ho già buttato giù una bozza per ${x.n}.`],
  (x) => [`Ciao${x.who},`, `mi occupo di siti per piccole attività di ${x.cat} a ${x.c}. Pensando a ${x.n} ho preparato una pagina di prova: la trova qui sotto, gratis, senza dovermi dare nessun dato.`],
  (x) => [`Buongiorno,`, `con ${x.r} recensioni e ${x.s} stelle ${x.n} ha già la parte difficile: farsi volere bene. Manca solo una pagina dove i clienti trovino menù, orari e WhatsApp in un tocco. L'anteprima è pronta.`],
  (x) => [`Salve${x.who},`, `ho preparato un'anteprima del sito di ${x.n} senza chiederle nulla: né dati, né pagamento. Le basta un clic per vederla da telefono, e poi decidete voi se interessa.`],
  (x) => [`Buongiorno${x.who},`, `chi non vi conosce cerca su Google prima di scegliere, e senza sito qualcuno si perde per strada. Per ${x.n} ho già preparato una bozza di pagina: la guardi quando vuole, senza impegno.`],
  (x) => [`Gentile ${x.n},`, `una domanda semplice: quando un cliente nuovo cerca "orari" o "menù", dove li trova? Su Google le informazioni sono poche. Vi ho preparato una pagina di prova con foto, orari e contatti.`],
  (x) => [`Buongiorno${x.who},`, `lavoro con attività di ${x.cat} e ho notato che ${x.n} non ha un sito suo. Ho preparato una bozza gratuita: se vi piace la personalizziamo con i vostri contenuti, altrimenti la ignorate e nulla è dovuto.`],
  (x) => [`Ciao,`, `${x.r} persone hanno lasciato una recensione a ${x.n}: segno che lavorate bene. Peccato che online non ci sia un sito che lo racconti. Ho preparato una bozza, la trovate qui sotto.`],
  (x) => [`Buongiorno${x.who},`, `i turisti e chi passa a ${x.c} spesso cerca su Google prima di scegliere. Con ${x.s} stelle meritate una pagina che vi faccia scegliere. Vi mostro un'anteprima gratuita di 30 secondi.`],
  (x) => [`Salve,`, `non vendo pubblicità e non ho abbonamenti strani. Faccio siti semplici per attività come ${x.n}, e per voi ne ho già preparato una bozza: la guardi gratis e mi dica se vi piace.`],
  (x) => [`Buongiorno${x.who},`, `ho visto che ${x.n} ha già una buona reputazione a ${x.c}. Un sito con orari, foto e WhatsApp diretto la renderebbe ancora più forte. Vi ho preparato una prima bozza da guardare.`],
  (x) => [`Ciao${x.who},`, `sto preparando alcune anteprime gratuite di siti per ${x.cat} di ${x.c} questa settimana. Ho iniziato da ${x.n}: la bozza è qui sotto, gratis e senza impegno.`],
  (x) => [`Buongiorno,`, `i vostri concorrenti in zona con una pagina propria compaiono prima e sembrano più solidi. Vorrei recuperare terreno per ${x.n}: posso mostrarvi un'anteprima gratuita prima di qualsiasi discorso di prezzo.`],
  (x) => [`Gentile team di ${x.n},`, `vi rubo dieci secondi: ho preparato una pagina di prova pensando a voi, con le vostre recensioni Google e i contatti giusti. Se vi piace la mettiamo online con il vostro dominio, altrimenti nessun problema.`],
  (x) => [`Buongiorno${x.who},`, `una curiosità: chi vi trova su Google dove guarda per sapere di più? Senza sito si perde qualcuno. Per ${x.n} ho già una bozza pronta, la apre con un clic.`],
  (x) => [`Salve,`, `${x.n} merita di essere vista online con foto e informazioni chiare. Ho preparato una pagina di prova gratuita: la guardate da telefono in mezzo minuto e poi decidete se ne vale la pena.`],
  (x) => [`Buongiorno${x.who},`, `ho una proposta per ${x.cat} come ${x.n}: un sito pronto in pochi giorni, ma prima ve lo faccio vedere gratis. La bozza è qui sotto, nessun impegno richiesto.`],
  (x) => [`Ciao,`, `breve e senza giri di parole: ho preparato la bozza del sito di ${x.n}. Prima la guardate, poi decidete voi. Se non vi interessa, ignorate pure questa email: non ne scriverò altre.`],
];

export const EMAIL_VARIANT_COUNT = SUBJECTS.length;

export function emailVariantIndex(l: Pick<Lead, "id" | "messageVariant">) {
  return variantIndex(l) % EMAIL_VARIANT_COUNT;
}

/** Escapes text before it goes into the HTML email body. */
export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface EmailDraft {
  to: string;
  subject: string;
  text: string;
}

/** Turns the (possibly edited) plain-text message into the HTML email body. */
export function htmlFromText(text: string, previewUrl: string, name: string) {
  return toHtml(text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), previewUrl, name);
}

function toHtml(paragraphs: string[], previewUrl: string, name: string) {
  const paras = paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1c1917">${escapeHtml(p).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}" style="color:#1d4ed8">${u}</a>`)}</p>`)
    .join("");
  return [
    `<!doctype html><html><body style="margin:0;padding:24px 12px;background:#f6f5f2;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">`,
    `<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:16px;padding:28px 24px;border:1px solid #e7e5e4">`,
    `<tr><td style="padding-top:16px">${paras}</td></tr>`,
    `<tr><td style="padding:8px 0 8px"><a href="${escapeHtml(previewUrl)}" style="display:inline-block;background:#1c1917;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:999px;font-size:16px;font-weight:600">Vedi l'anteprima del sito di ${escapeHtml(name)}</a></td></tr>`,
    `</table></td></tr></table></body></html>`,
  ].join("");
}

/** Builds a personalized email draft (subject, plain text, HTML) for one lead. */
export function emailDraft(l: Lead, previewUrl: string, variant = emailVariantIndex(l)): EmailDraft {
  const v = ((variant % EMAIL_VARIANT_COUNT) + EMAIL_VARIANT_COUNT) % EMAIL_VARIANT_COUNT;
  const owner = l.owner?.split(" ")[0];
  const x: Ctx = {
    n: l.name,
    c: l.city,
    cat: l.category.toLowerCase(),
    r: l.reviews,
    s: l.rating.toLocaleString("it-IT"),
    who: owner ? ` ${owner}` : "",
  };
  const subject = SUBJECTS[v]?.(x) ?? `Una bozza per ${x.n}`;
  return { to: l.emails?.[0] ?? "", subject, text: firstEmailText(l, previewUrl) };
}

/** The owner's fixed first-contact email. The Google-reviews compliment appears only
 *  when the lead really has Google reviews (never for OSM/directory leads). */
export function firstEmailText(l: Lead, previewUrl: string) {
  const hasReviews = !l.source && l.reviews > 0;
  return [
    "Buongiorno,",
    "Mi chiamo Gabriele e mi occupo di sviluppo web per studi medici e professionali a Palermo.",
    hasReviews
      ? "Vi contatto perché ho notato che lo studio ha un'ottima reputazione su Google (complimenti per le recensioni!), ma non ha ancora un sito web ufficiale."
      : "Vi contatto perché ho notato che lo studio non ha ancora un sito web ufficiale.",
    "Per questo motivo, ho preparato una bozza d'esempio di un sito web pensato su misura per voi al prezzo più basso sul mercato.",
    "Inclusa nel sito c'è una funzione che permette al paziente di richiedere un appuntamento da smartphone in 30 secondi: la richiesta arriva istantaneamente via email alla vostra segreteria che deve solo ricontattare il paziente per confermare l'orario. Zero perdite di tempo per il vostro personale e zero pazienti persi.",
    "Sareste aperti a dare un'occhiata senza alcun impegno a una breve anteprima di come verrebbe il vostro sito?",
    `Ecco l'anteprima: ${previewUrl}`,
    "Se preferite, ci facciamo una chiamata di 5 minuti.",
    "Un cordiale saluto,",
    EMAIL_SIGNATURE,
  ].join("\n\n");
}

/** Next variant in the rotation, so the user can ask for a different text. */
export function nextEmailVariant(l: Pick<Lead, "id" | "messageVariant">, current: number) {
  const base = emailVariantIndex(l);
  return (current === base ? base + 1 : current + 1) % EMAIL_VARIANT_COUNT;
}
