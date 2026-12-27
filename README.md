# Libreria

App personale per la collezione di manga. React, TypeScript e Vite; i dati stanno in un repository privato a parte.

## Comandi
- `npm install`: la prima volta
- `npm run dev`: app in sviluppo su http://localhost:5173, si aggiorna mentre si scrive
- `npm test`: prove sulla logica dei dati
- `npm run prove`: compila ed esegue le prove nel browser, con Chrome e dati inventati
- `npm run controlla`: tutte le prove
- `npm run pubblica`: tutte le prove e, se passano, push su `main`, che mette online l'app
- `npm run copia`: copia collezione, copertine e cronologia in `Documents\Backup\Libreria`
- `npm run ripristina`: mostra le versioni precedenti e cosa cambierebbe, poi riporta tutta la collezione o solo alcune serie. Da una copia: `npm run ripristina -- "percorso\collezione.json"`
- `npm run build`: controllo dei tipi e versione da pubblicare in `dist/`

Attenzione: collegando la chiave in sviluppo si modificano i dati veri. Per provare senza toccarli: "Usa solo su questo dispositivo". Se la chiave è già collegata: Riepilogo, "Scollega questo dispositivo".

## Dove mettere le mani
- `src/tema.css`: colori, caratteri, angoli, misure
- `src/componenti/` e `src/viste/`: ogni componente ha accanto il suo stile `.module.css`
- `src/dati/`: raccolta, ricerca, copertine e sincronizzazione con GitHub. Dopo una modifica qui eseguire `npm test`
- `src/sw.js`: copia dell'app per aprirla senza rete; versione ed elenco dei file li scrive `vite.config.ts`

## Pubblicazione
A ogni push GitHub esegue tutte le prove, anche con WebKit (il motore di Safari). Se passano e il ramo è `main`, pubblica su GitHub Pages.

Regole e dettagli per chi modifica il codice: `CLAUDE.md`.
