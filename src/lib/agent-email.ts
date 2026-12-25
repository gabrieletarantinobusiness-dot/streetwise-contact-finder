import type { Category, Lead } from './leads-data';
import { EMAIL_SIGNATURE } from './email-message';

// The owner's nine first-contact emails, one per category. Only four things adapt to the lead,
// and only from saved facts: the town, the greeting, whether a website exists and whether the
// listing really has Google reviews. Nothing else is ever filled in.
interface Template {
  field: string;            // "mi occupo di sviluppo web per ..."
  lei: boolean;             // formal singular ("La contatto") instead of plural ("Vi contatto")
  greet: 'titolari' | 'nome' | 'dott' | 'full';
  place: string;            // "il vostro ristorante"
  of: string;               // "del vostro ristorante"
  dated: string;            // how the existing site is described
  pain: string;
  feature: string;
  ask: string;
}

const DATED = 'datato e non ottimizzato per telefono';
const draft = (who: string) => `Per questo motivo ho preparato una bozza d'esempio di un sito web pensato su misura per ${who} al prezzo più basso sul mercato.`;
const ASK_VOI = 'Sareste aperti a dare un\'occhiata, senza alcun impegno, a una breve anteprima di come verrebbe il vostro sito?';

export const AGENT_TEMPLATES: Record<Category, Template> = {
  'Ristoranti & Pizzerie': {
    field: 'il settore della ristorazione', lei: false, greet: 'titolari', place: 'il vostro ristorante', of: 'del vostro ristorante', dated: DATED,
    pain: `E le assicuro che un cliente che non trova subito il menu o si sente spaesato è un cliente perso. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al cliente di prenotare un tavolo da smartphone in 30 secondi: la richiesta arriva istantaneamente via email alla vostra segreteria, che deve solo ricontattare il cliente per confermare l\'orario. Zero perdite di tempo per il vostro personale e zero coperti persi.',
    ask: ASK_VOI,
  },
  Bar: {
    field: 'locali e attività di ristorazione', lei: false, greet: 'titolari', place: 'il vostro bar', of: 'del vostro bar', dated: DATED,
    pain: `E le assicuro che chi cerca un posto per un aperitivo o una colazione e non vede subito orari, listino e atmosfera da mobile finisce per andare altrove. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al cliente di prenotare un tavolo o richiedere informazioni per feste ed eventi da smartphone in 30 secondi: la richiesta arriva istantaneamente via email al vostro staff, che deve solo confermare la disponibilità. Zero perdite di tempo e più prenotazioni.',
    ask: ASK_VOI,
  },
  Idraulici: {
    field: 'artigiani e imprese di servizi', lei: true, greet: 'nome', place: 'la sua ditta', of: 'della sua ditta', dated: 'datato e poco pratico da consultare su telefono',
    pain: `E le assicuro che quando una persona ha una perdita o un guasto urgente, se non trova subito un modo semplice per contattarla da smartphone chiama il prossimo in lista. ${draft('lei')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al cliente di richiedere un preventivo o un intervento da smartphone in 30 secondi: la richiesta arriva istantaneamente via email sul suo telefono, così le basta richiamare il cliente per fissare l\'orario. Zero perdite di tempo e zero chiamate perse.',
    ask: 'Sarebbe aperto a dare un\'occhiata, senza alcun impegno, a una breve anteprima di come verrebbe il suo sito?',
  },
  'Meccanici & Carrozzerie': {
    field: 'officine e attività locali', lei: false, greet: 'titolari', place: 'la vostra officina', of: 'della vostra officina', dated: DATED,
    pain: `E le assicuro che un automobilista che cerca un tagliando o una riparazione e si trova davanti a un sito poco chiaro da mobile è un cliente perso. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al cliente di prenotare un tagliando o richiedere un preventivo da smartphone in 30 secondi: la richiesta arriva istantaneamente via email in accettazione, così il vostro team deve solo ricontattare il cliente per confermare giorno e orario. Zero perdite di tempo e officina sempre organizzata.',
    ask: ASK_VOI,
  },
  'Parrucchieri & Barbieri': {
    field: 'saloni di bellezza e barber shop', lei: true, greet: 'nome', place: 'il vostro salone', of: 'del vostro salone', dated: DATED,
    pain: `E le assicuro che nel settore beauty l'immagine è tutto: un sito poco curato o scomodo da mobile fa perdere nuovi clienti prima ancora che vedano i vostri lavori. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al cliente di prenotare taglio, colore o barba da smartphone in 30 secondi: la richiesta arriva istantaneamente via email in salone, così dovete solo confermare l\'orario. Zero telefonate che interrompono il lavoro e agenda sempre piena.',
    ask: 'Sarebbe aperto a dare un\'occhiata, senza alcun impegno, a una breve anteprima di come verrebbe il vostro sito?',
  },
  'Centri Estetici': {
    field: 'centri estetici e benessere', lei: false, greet: 'titolari', place: 'il vostro centro', of: 'del vostro centro', dated: DATED,
    pain: `E le assicuro che chi cerca un trattamento estetico si affida molto alla prima impressione: un sito scomodo da navigare o poco professionale da mobile è una potenziale cliente persa. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette alla cliente di prenotare un trattamento o una consulenza da smartphone in 30 secondi: la richiesta arriva istantaneamente via email alla reception, che deve solo confermare l\'orario. Zero perdite di tempo durante le sedute e più prenotazioni.',
    ask: 'Sareste aperte a dare un\'occhiata, senza alcun impegno, a una breve anteprima di come verrebbe il vostro sito?',
  },
  Dentisti: {
    field: 'studi dentistici e medici', lei: true, greet: 'dott', place: 'il vostro studio', of: 'del vostro studio', dated: DATED,
    pain: `E le assicuro che oggi molti pazienti scelgono il dentista partendo dallo smartphone: un sito poco chiaro o vecchio non trasmette la stessa professionalità del vostro lavoro. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al paziente di richiedere una visita o un appuntamento da smartphone in 30 secondi: la richiesta arriva istantaneamente via email alla vostra segreteria, che deve solo ricontattare il paziente per confermare l\'orario. Zero perdite di tempo per il personale e zero pazienti persi.',
    ask: ASK_VOI,
  },
  Nutrizionisti: {
    field: 'professionisti della salute', lei: true, greet: 'full', place: 'il suo studio', of: 'del suo studio', dated: DATED,
    pain: `E le assicuro che chi cerca un nutrizionista ha bisogno di capire subito il suo metodo e trovare facilmente come prenotare da smartphone; altrimenti si sente spaesato e sceglie qualcun altro. ${draft('lei')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette al paziente di prenotare la prima visita da smartphone in 30 secondi: la richiesta arriva istantaneamente via email a lei o alla sua segreteria, così basta ricontattare la persona per confermare l\'orario. Zero perdite di tempo e più nuovi pazienti.',
    // The original reads "aperto/a": the owner's gender is unknown, so the question avoids it.
    ask: 'Le andrebbe di dare un\'occhiata, senza alcun impegno, a una breve anteprima di come verrebbe il suo sito?',
  },
  Palestre: {
    field: 'palestre e centri fitness', lei: false, greet: 'titolari', place: 'la vostra palestra', of: 'della vostra palestra', dated: DATED,
    pain: `E le assicuro che chi cerca una nuova palestra e non trova subito gli orari dei corsi, gli spazi o come prenotare una prova da smartphone finisce per iscriversi altrove. ${draft('voi')}`,
    feature: 'Inclusa nel sito c\'è una funzione che permette all\'utente di prenotare una prova gratuita o chiedere info sugli abbonamenti da smartphone in 30 secondi: la richiesta arriva istantaneamente via email alla vostra reception, che deve solo ricontattare il cliente per confermare giorno e orario. Zero perdite di tempo per lo staff e più nuovi iscritti.',
    ask: ASK_VOI,
  },
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function greeting(t: Template, owner: string | undefined) {
  const parts = (owner ?? '').trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return t.greet === 'titolari' ? 'Buongiorno Gentili Titolari,' : 'Buongiorno,';
  if (t.greet === 'dott') return `Buongiorno Dott. ${parts[parts.length - 1]},`;
  if (t.greet === 'full') return `Buongiorno ${parts.join(' ')},`;
  return `Buongiorno ${first},`;
}

type AgentLead = Pick<Lead, 'name' | 'category' | 'city' | 'reviews'> & Partial<Pick<Lead, 'website' | 'owner' | 'source'>>;

/** Google reviews are complimented only when the listing really is a Google one with reviews. */
export const hasGoogleReviews = (l: AgentLead) => l.reviews > 0 && l.source !== 'osm' && l.source !== 'pg';

/** First-contact email for one lead: the owner's template for its category, adapted to saved facts only. */
export function agentFirstEmail(l: AgentLead, previewUrl?: string) {
  const t = AGENT_TEMPLATES[l.category] ?? AGENT_TEMPLATES['Ristoranti & Pizzerie'];
  const town = (l.city || '').split(',')[0]?.trim();
  const contact = t.lei ? 'La contatto' : 'Vi contatto';
  const reviews = hasGoogleReviews(l);
  const site = !!l.website;
  const noticed = reviews
    ? `${t.place} ha un'ottima reputazione su Google (complimenti per le recensioni!), ma ${site ? `il sito web è ${t.dated}` : 'la scheda pubblica che ho consultato non indica un sito web'}.`
    : site ? `il sito web ${t.of} è ${t.dated}.` : `la scheda pubblica che ho consultato non indica un sito web per ${t.place}.`;
  const text = [
    greeting(t, l.owner),
    `Mi chiamo Gabriele e mi occupo di sviluppo web per ${t.field}${town ? ` a ${town}` : ''}.`,
    `${contact} perché ho notato che ${noticed}`,
    t.pain,
    t.feature,
    t.ask,
    ...(previewUrl
      ? [`Ecco l'anteprima: ${previewUrl}`, `Se ${t.lei ? 'preferisce' : 'preferite'}, ci facciamo una chiamata di 5 minuti.`]
      : [`Nel caso, ${t.lei ? 'le' : 'vi'} mando un link o ci facciamo una chiamata di 5 minuti.`]),
    'Un cordiale saluto,',
    EMAIL_SIGNATURE,
  ].join('\n\n');
  return { subject: `Una bozza di sito per ${cap(l.name.trim())}`.slice(0, 150), text };
}

/** A rewritten draft must still carry the lead's own preview link and the owner's signature. */
export function keepLinkAndSignature(text: string, previewUrl: string) {
  let out = text.replace(/\r/g, '').trim();
  const signed = out.includes('Gabriele Tarantino');
  if (!out.includes(previewUrl)) {
    const line = `Ecco l'anteprima: ${previewUrl}`;
    const at = signed ? out.lastIndexOf('Un cordiale saluto') : -1;
    out = at > 0 ? `${out.slice(0, at).trim()}\n\n${line}\n\n${out.slice(at)}` : `${out}\n\n${line}`;
  }
  return signed ? out : `${out}\n\n${EMAIL_SIGNATURE}`;
}

export const AGENT_BATCH = 20; // drafts prepared per click, so one tap never floods the queue
