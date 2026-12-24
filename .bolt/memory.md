# Project memory

## Product intent & audience

- Progetto "LeadHunter": servizio che ricerca attività locali (PagineGialle, OpenStreetMap, Apify, Google Places), le trasforma in lead e genera siti anteprima per categoria, con link condivisibili. L'utente lavora in italiano, gestisce il lavoro via roadmap e chiede di "finire il lavoro".
- Categoria "Nutrizionisti" completamente implementata e verificata: selezione in ricerca, riconoscimento su tutte le fonti, settore dedicato nei siti anteprima, titolo "Nutrizionista" nei link condivisi.
- Esiste già un "Agente email" che prepara la prima email di contatto per i lead; l'utente approva/rifiuta ogni invio da CRM o Telegram.
- Nuova direzione confermata dall'utente ("esatto"): aggiungere agenti AI per automazione del lavoro oggi manuale:
  - Agente "trova lead": ricerca autonoma per città+categoria delle attività senza sito, usando solo fonti già collegate e gratuite (PagineGialle, OpenStreetMap), con tetto risultati per non esaurire le quote.
  - Agente "contatti e follow-up": completa dati mancanti (email, Instagram) e prepara come bozze la seconda/terza email di sollecito dopo giorni di silenzio.
  - Tutto finisce nella coda di approvazione esistente (pulsanti: approva, Gmail, modifica con AI, rifiuta) con notifiche e azioni dirette anche su Telegram.
  - Tetti giornalieri per ogni agente (come già per le email); gli agenti usano solo fatti salvati sui lead, mai contenuti inventati; test automatici per ogni pezzo nuovo.

## Brand personality & voice

- Comunicazione utile e orientata al risultato: risposte in italiano, con riepiloghi di stato, lavoro svolto e bottleneck in elenchi numerati, e domande puntuali prima di procedere.

## Visual design & UX direction

- Ogni categoria professionale ha un settore dedicato nei siti anteprima: testi, colori e struttura pagina propri.
- Link condivisi mostrano la categoria nel titolo (es. "Nutrizionista").
- CRM: coda "da approvare" con quattro pulsanti (approva, Gmail, modifica con AI, rifiuta); Telegram come canale parallelo per avvisi e azioni rapide.
- Ricerca con categorie selezionabili; verifica desktop via test fatta, mobile dal vivo ancora da fare.

## Decisions, constraints & rationale

- Stack: Vite + React. Pacchetti gestiti con Bun; `npm install` crasha su questo progetto (peer-set con lockfile di Bun) — usare Bun.
- 176 test tutti passanti; build senza errori. Roadmap aggiornata allo stato verificato.
- Gli agenti non salvano nulla in automatico: tutto passa dall'approvazione dell'utente (stessa regola dell'agente email esistente).
- Priorità delle fonti gratuite già integrate per l'agente "trova lead", con tetti di volume per proteggere le quote.

## Open questions & assumptions

- In attesa delle risposte dell'utente (piano agenti confermato ma non ancora in build):
  1. Partire dall'agente "trova lead" o dal follow-up?
  2. I lead trovati vanno salvati direttamente nel CRM o solo in una lista "proposta" da confermare?
  3. Giorni di silenzio prima del follow-up: 3, 5, una settimana?
- Verifica mobile della selezione Nutrizionisti da fare dal vivo (l'assistente non può aprire il browser).
- Invio email reale pronto ma bloccato: serve un destinatario esplicitamente autorizzato fornito dall'utente (nessuna credenziale in memoria).
- Pubblicazione Vercel bloccata da errore 403 sui permessi dell'account: serve un token con autorizzazione di pubblicazione aggiornato nelle connessioni (gestito in storage sicuro, non in memoria).