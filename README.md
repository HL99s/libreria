# Libreria

App personale per le collezioni di manga, light novel, Funko Pop e LEGO. React, TypeScript, Vite e Mantine; i dati stanno in un repository privato a parte.

## Comandi
- `npm install`: la prima volta. Serve Node 24 o successivo
- `npm run dev`: app in sviluppo su http://localhost:5173, si aggiorna mentre si scrive
- `npm test`: prove sulla logica dei dati
- `npm run prove`: compila ed esegue le prove nel browser, con Chrome e dati inventati
- `npm run stile`: cerca errori comuni (Oxlint) e controlla la formattazione (Prettier). `npm run formatta` corregge ciò che può
- `npm run controlla`: stile e tutte le prove
- `npm run pubblica`: stile, prove sui dati, compilazione e prove dello zoom; se passano, push su `main`, e GitHub mette online l'app dopo tutte le prove
- `npm run copia`: copia collezioni, copertine e cronologia in `Documents\Backup\Libreria` e toglie le copie precedenti, se quella nuova le comprende
- `npm run ripristina`: mostra le versioni precedenti e cosa cambierebbe, poi riporta tutto o solo alcune voci, con le loro foto anche se erano state tolte. Da una copia: `npm run ripristina -- "percorso\dati\manga.json"`, che confronta tutte e quattro le collezioni di quella copia
- `npm run pulisci`: fa una copia, elenca le foto che nessuna scheda usa da almeno 30 giorni e, se si conferma, le toglie da GitHub. Restano nella cronologia
- `npm run build`: controllo dei tipi e versione da pubblicare in `dist/`

Attenzione: collegando la chiave in sviluppo si modificano i dati veri. Per provare senza toccarli: `http://localhost:5173/?demo`, con dati inventati e un GitHub finto.

## Dove mettere le mani
- `src/app/tema.css`: colori e misure, chiari e scuri. `src/app/tema.ts`: verde, carattere e componenti di Mantine
- `src/app/`: avvio, navigazione e indirizzi delle pagine
- `src/features/`: una cartella per funzionalità (collezione, serie, oggetti, acquisti, riepilogo, cronologia, impostazioni, accesso), con pagine e stili `.module.css`
- `src/shared/`: i pezzi usati da più parti
- `src/domain/`: le regole sulla collezione (conteggi, ricerca, unione tra dispositivi). Dopo una modifica qui eseguire `npm test`
- `src/services/`: salvataggio nel browser, sincronizzazione con GitHub, copertine, aggiornamenti
- `src/sw.js`: copia dell'app per aprirla senza rete; versione ed elenco dei file li scrive `vite.config.ts`
- `scripts/`: i comandi `pubblica`, `copia` e `ripristina`, e `percorso.ts`, che dice se l'app è cambiata e va pubblicata
- `test/`: tutte le prove. `unit/` per i dati, la sincronizzazione e la scelta del percorso di pubblicazione (`npm test`), `browser/` per l'app compilata e i backup (`npm run prove`)

## Pubblicazione
A ogni push GitHub esegue tutte le prove, anche con WebKit (il motore di Safari). Se passano, dal ramo `main` pubblica su GitHub Pages, tranne quando l'app è identica alla versione online (`scripts/percorso.ts`).

Regole per chi modifica il codice: `CLAUDE.md`.
