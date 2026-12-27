# Project memory

## Product intent & audience

- App CRM/automazione per agenzia web: gestione lead clienti, generazione bozze email con AI (riscrittura email), approvazione delle bozze via bot Discord, invio tramite Brevo o Gmail.
- Integrazione WhatsApp: invio tramite link "clicca per chattare" (wa.me) — l'utente invia manualmente dalla propria WhatsApp; nessuna API WhatsApp Business (a pagamento) in uso.
- CRM contiene schede cliente con nome, attività, città, cellulare/WhatsApp, badge "WhatsApp verificato"; formattazione numeri per WhatsApp già esistente.
- Nuova richiesta in corso: quinto pulsante "Messaggio WhatsApp" nei messaggi di approvazione Discord che apre la chat WhatsApp del cliente con messaggio personalizzato + link anteprima sito.

## Brand personality & voice

- Comunicazione rivista all'utente in italiano, tono professionale e pratico; spiegazioni semplificate ("un tap e WhatsApp è aperta").

## Visual design & UX direction

- Messaggi Discord di approvazione con pulsanti: attualmente quattro (Approva con Brevo, Invia da Gmail, Chiedi modifica, Rifiuta); il nuovo pulsante è un link diretto (wa.me) senza interazione col bot.
- Messaggi WhatsApp a catalogo personalizzati: saluto variabile, riferimenti a nome attività, città, recensioni, link anteprima.
- Pattern UX: nascondere azioni non applicabili (es. pulsante WhatsApp nascosto se numero non compatibile), come già fatto col badge "WhatsApp verificato".

## Decisions, constraints & rationale

- Framework: Vite + React.
- Invio WhatsApp solo via deep link manuale: evitati costi/complessità API WhatsApp Business.
- Pulsante WhatsApp condizionato alla presenza di numero compatibile (cellulare italiano o numero dichiarato WhatsApp), riusando la logica di formattazione del CRM.
- Generazione del pulsante ripetuta a ogni aggiornamento/riscrittura AI della bozza, così link sempre coerente con versione corrente.
- Sicurezza Discord: canale privato già collegato e verificato, server di proprietà del bot, nessuna menzione automatica; stesse regole di protezione esistenti.
- Test da aggiornare: pulsante compare solo con numero adatto, scompare se lead non contattabile, testo entro limiti di lunghezza del link WhatsApp; gli altri quattro pulsanti non devono regredire.
- Nessuna nuova credenziale o account richiesti all'utente.

## Open questions & assumptions

- Testo WhatsApp: stesso tipo del primo contatto CRM o follow-up "anteprima pronta"? (in attesa di risposta)
- Messaggio generato dall'AI o testo a catalogo personalizzato (più veloce, senza costi)? (in attesa di risposta)
- Pulsante solo su nuove bozze o anche su quelle già presenti in Discord? (in attesa di risposta)
- Assunto: lo storico messaggi WhatsApp generati non richiede tracking/analytics per ora.