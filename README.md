# Libreria

App personale per la collezione di manga. React, TypeScript e Vite; i dati stanno in un repository privato a parte.

## Comandi
- `npm install`: la prima volta
- `npm run dev`: app in sviluppo su http://localhost:5173, si aggiorna mentre si scrive
- `npm test`: prove sulla logica dei dati
- `npm run build`: controllo dei tipi e versione da pubblicare in `dist/`

Attenzione: collegando la chiave in sviluppo si modificano i dati veri. Per provare senza toccarli: "Usa solo su questo dispositivo".

## Dove mettere le mani
- `src/tema.css`: colori, caratteri, angoli, misure
- `src/componenti/` e `src/viste/`: ogni componente ha accanto il suo stile `.module.css`
- `src/dati/`: raccolta, ricerca, copertine e sincronizzazione con GitHub. Dopo una modifica qui eseguire `npm test`
- `src/sw.js`: copia dell'app per aprirla senza rete; versione ed elenco dei file li scrive `vite.config.ts`

## Pubblicazione
A ogni push su `main`, `.github/workflows/pubblica.yml` esegue prove e compilazione e pubblica su GitHub Pages.
