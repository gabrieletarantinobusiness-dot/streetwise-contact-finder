# Project memory

## Product intent & audience

- App CRM/automazione per agenzia web: gestione lead clienti, generazione bozze email con AI (riscrittura email), approvazione delle bozze via bot Discord, invio tramite Brevo o Gmail.
- Integrazione WhatsApp: invio tramite deep link manuale (wa.me) — l'utente invia dalla propria WhatsApp; nessuna API WhatsApp Business.
- CRM contiene schede cliente con nome, attività, città, cellulare/WhatsApp, badge "WhatsApp verificato"; formattazione numeri per WhatsApp già esistente.
- Funzione approvata in pianificazione: quinto pulsante "Messaggio WhatsApp" nei messaggi di approvazione Discord, con messaggio di primo contatto scritto dall'AI (attività, città, recensioni, link anteprima sito) e pulsante aggiunto anche alle bozze già in attesa su Discord (via sync, senza duplicati; bozze inviate/rifiutate intoccate). Fallback a testo a catalogo se l'AI non è raggiungibile.

## Brand personality & voice

- Comunicazione in italiano, tono professionale e pratico; spiegazioni semplificate ("un tap e WhatsApp è aperta").

## Visual design & UX direction

- Messaggi Discord di approvazione con pulsanti: quattro esistenti (Approva con Brevo, Invia da Gmail, Chiedi modifica, Rifiuta) + nuovo pulsante WhatsApp come link diretto wa.me, senza interazione col bot.
- Pattern UX: nascondere azioni non applicabili (pulsante WhatsApp assente se numero non compatibile), come il badge "WhatsApp verificato".

## Decisions, constraints & rationale

- Framework: Vite + React.
- WhatsApp solo via deep link manuale: evitati costi/complessità API Business.
- Pulsante condizionato a numero compatibile (cellulare italiano o numero dichiarato WhatsApp), riusando la logica di formattazione del CRM.
- Messaggio WhatsApp scritto dall'AI a ogni generazione/riscrittura bozza, salvato insieme alla bozza (coerenza con la versione corrente); testo entro limiti di lunghezza del link con troncamento di sicurezza.
- Backfill delle bozze in attesa tramite sync, idempotente (nessuna duplicazione).
- Sicurezza Discord: canale privato verificato, server di proprietà del bot, nessuna menzione automatica; nessuna nuova credenziale richiesta (usa chiave Groq già configurata).
- Test: pulsante solo con numero adatto, nessuna regressione dei quattro pulsanti esistenti, backfill senza duplicati.

## Open questions & assumptions

- Risolto: messaggio = primo contatto, scritto dall'AI, pulsante anche su bozze già presenti.
- Assunto: nessun tracking/analytics sui messaggi WhatsApp per ora.