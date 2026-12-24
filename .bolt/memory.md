# Project memory

## Product intent & audience

- Progetto esistente gestito via roadmap; l'utente lavora in italiano e chiede di "finire il lavoro" — focus su completamento attività pendenti, verifiche e sblocco dipendenze esterne.
- Dominio: servizio che ricerca professionisti (PagineGialle, OpenStreetMap, Apify, Google Places) e genera siti anteprima per categoria, con link condivisibili.
- Categoria "Nutrizionisti" (ultima attività roadmap realizzabile) è completamente implementata e verificata: selezione in ricerca, riconoscimento su tutte le fonti, settore dedicato con testi/colori/struttura pagina nei siti anteprima, titolo "Nutrizionista" nei link condivisi.

## Brand personality & voice

- Comunicazione utile e orientata al risultato: l'assistente riassume stato, lavoro svolto e bottleneck con elenchi numerati in italiano.

## Visual design & UX direction

- Ogni categoria professionale ha un settore dedicato nei siti anteprima: testi, colori e struttura pagina propri.
- Link condivisi mostrano la categoria nel titolo (es. "Nutrizionista").
- Ricerca con categorie selezionabili, verificata desktop via test; verifica mobile dal vivo ancora da fare.

## Decisions, constraints & rationale

- Stack: Vite + React. Gestione pacchetti via Bun; `npm install` crasha su questo progetto (peer-set con lockfile di Bun) — usare Bun.
- 176 test, tutti passanti; build senza errori.
- Roadmap aggiornata per riflettere lo stato verificato.

## Open questions & assumptions

- Verifica mobile della selezione Nutrizionisti da fare dal vivo (l'assistente non può aprire il browser).
- Invio email reale pronto ma bloccato: serve un destinatario esplicitamente autorizzato fornito dall'utente (nessuna credenziale in memoria).
- Pubblicazione Vercel bloccata da errore 403 sui permessi dell'account: serve un token con autorizzazione di pubblicazione aggiornato nelle connessioni (gestito in storage sicuro, non in memoria).