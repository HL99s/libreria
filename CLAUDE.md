# Libreria

App personale per quattro collezioni (manga, light novel, Funko Pop e LEGO), usata da PC e iPhone. React, TypeScript, Vite e Mantine, senza server: la pagina è su GitHub Pages, i dati in un repository privato a parte (`libreria-dati`), letto e scritto dal browser con le API di GitHub. Codice, commenti e testi sono in italiano.

## Comandi
- `npm run dev`: sviluppo su http://localhost:5173
- `npm test`: prove sulla logica dei dati (Vitest, meno di un secondo)
- `npm run prove`: compila ed esegue le prove nel browser (Playwright, circa 20 secondi). Una sola: `npx playwright test prove/collezione.spec.ts -g "filtri"`, dopo `npm run build`
- `npm run stile`: Oxlint e Prettier. `npm run formatta` corregge ciò che può. Niente ESLint: `typescript-eslint` non supporta TypeScript 7
- `npm run controlla`: stile e tutte le prove
- `npm run pubblica`: stile, tutte le prove e, se passano, push su `main`. Vuole tutto già in un commit. Se Smart App Control blocca Oxlint, fa il resto e lascia quel controllo a GitHub, che lo esegue prima di pubblicare
- `npm run copia`: copia i dati veri in `Documents\Backup\Libreria`. `npm run ripristina`: li riporta a una versione precedente, scrivendo su `libreria-dati`: lo conferma l'utente. Entrambi in `script/salvataggi.ts`; per provarli usare un repository finto con le variabili `LIBRERIA_DATI` e `LIBRERIA_BACKUP`

## Struttura
- `src/app/`: avvio e struttura della pagina. `App.tsx` sceglie tra accesso e app e contiene gli indirizzi (React Router, dopo `#` perché GitHub Pages serve solo file), `Struttura.tsx` la navigazione intorno alle pagine. `tema.ts`: verde, carattere e impostazioni dei componenti Mantine. `tema.css`: gli altri colori, chiari e scuri, e le regole comuni. Se cambia `--fondo`, aggiornare anche `ColoreBarra.tsx` e `index.html`
- `src/funzioni/`: una cartella per funzionalità, con pagine, finestre e stili `.module.css`: `accesso`, `collezione`, `serie`, `acquisti`, `riepilogo`, `cronologia`, `impostazioni`, `oggetti` (pagina e modulo di Funko e LEGO). `serie/azioni.ts` e `oggetti/azioni.ts`: modifiche con un tocco, con "Annulla"
- `src/comuni/`: solo pezzi usati da più funzioni (copertina, foto ingrandita, fascetta, finestra, messaggio)
- `src/dominio/`: regole pure, senza rete, browser né React. `tipi.ts` formato dei dati, `collezioni.ts` le quattro collezioni e i loro file su GitHub, `oggetti.ts` Funko e LEGO, `serie.ts` conteggi e modifiche, `unione.ts` unione tra dispositivi, `ripristino.ts` ritorno a una versione precedente (usato solo da `script/salvataggi.ts`), `ricerca.ts` filtri e ordine, `cronologia.ts` volumi per data di arrivo (più serie nello stesso istante = importazione, senza data), `situazione.ts` frase sui volumi posseduti (stesso totale della copertina: `copie()`), `tipo.ts` manga o novel (il titolo finisce con "(novel)"; si decide aggiungendo la serie e dall'interfaccia non si cambia), `esempi.ts` dati inventati per le prove
- `src/servizi/`: browser e rete
  - `archivio.ts` copia locale; `modifiche.ts`: ogni modifica passa da `cambia()`, che salva e programma l'invio
  - `sincronizza.ts`, `github.ts`, `copertine.ts` rete; `dispositivo.ts` impostazioni in `localStorage`; `deposito.ts` valori condivisi con React (`useDeposito`); `aggiornamento.ts` nuove versioni
- `src/sw.js`: apertura senza rete e aggiornamenti; versione ed elenco dei file li scrive `vite.config.ts`
- `script/`: comandi per il PC, in TypeScript eseguito direttamente da Node (solo sintassi cancellabile: niente `enum`)
- `prove/`: prove nel browser. `base.ts` contiene la collezione inventata e il GitHub finto

Le dipendenze vanno in un verso solo: `app` → `funzioni` → `comuni` → `servizi` → `dominio`. Oxlint blocca le importazioni circolari e quelle che escono dal loro strato. Tra funzioni si possono importare solo `serie` e `oggetti`.

## Interfaccia
- Componenti di Mantine, icone Tabler, carattere Archivo. Ciò che Mantine non ha si scrive con CSS Modules e le variabili di `tema.css`.
- **Mantine e la CSP.** Mantine inserirebbe alcuni `<style>`, che la CSP blocca. Per questo le variabili del tema si scrivono in un file CSS alla compilazione (`vite.tema.ts`), lo scorrimento sotto le finestre si blocca da `tema.css` e `useMantineColorScheme` vuole `keepTransitions`. Non usare le proprietà di stile con valori diversi per larghezza (`mt={{ base: 10, md: 20 }}`), `Grid`, `SimpleGrid`, `visibleFrom` e `hiddenFrom`: usare CSS Modules. Le prove falliscono a ogni blocco della CSP.
- La larghezza che separa telefono e PC è 800px, nei CSS e in `comuni/schermo.ts`.
- Ricerca e filtri stanno nell'indirizzo, ma i campi leggono lo stato locale (`collezione/ricerca.ts`): l'indirizzo si aggiorna in ritardo e si perderebbero lettere.
- "Indietro" chiude la finestra aperta: ogni finestra usa `useChiudiConIndietro` (`Finestra` lo fa già) e il blocco è uno solo, in `Struttura.tsx`. Prima di cambiare pagina da una finestra va chiusa, come in "Elimina serie".
- Una finestra aperta non cambia mai misura: le parti alternative stanno una sull'altra (`AggiungiVolume.module.css`), gli avvisi hanno il posto riservato e i moduli hanno altezza fissa. Lo controlla `prove/finestre.spec.ts`.
- In "Da comprare" niente deve spostarsi sotto il dito: né i volumi comprati né l'avviso di rete assente.
- "Annulla" non rimette mai la serie di prima: usa `annullaVolumi`, che tocca solo ciò che è cambiato e vince sugli altri dispositivi.

## Regole
- **Il repository è pubblico.** Mai chiavi, dati veri della collezione o copertine, nemmeno nelle prove: usare la collezione inventata.
- **Non perdere dati.** `serie.ts` e `unione.ts` restituiscono sempre oggetti nuovi. Ogni modifica a un volume o a una scheda aggiorna il suo momento `t` (con `dopo()`), altrimenti un altro dispositivo la annulla. La data in cui un volume è entrato si legge con `entrato()`, mai da `t`: dopo un "Annulla" o un cambio di nome è a parte. Una serie si elimina con `eliminata: true`, mai togliendola. I campi sconosciuti vanno conservati. Una finestra aperta può avere dati superati: al salvataggio applicare solo le differenze rispetto all'apertura (`salvaSerie`).
- **Un file per collezione.** Su GitHub, in `dati/`: `manga.json`, `novel.json`, `funko.json`, `lego.json`. Le copertine sono in `copertine/`, in una cartella per collezione (`manga`, `novel`, `funko`, `lego`); in `cop` c'è solo il nome del file, cioè titolo e sigla (`perFile`). Un nome non si riusa mai, perché i dispositivi le tengono in copia per nome; quelle non più usate le tolgono dopo la sincronizzazione. Sul dispositivo stanno insieme in un solo `Dati`: si leggono e uniscono tutti, poi `parte()` li divide e si scrivono solo quelli cambiati. Una serie sta in un file o nell'altro in base al titolo (`tipo.ts`).
- **Compatibilità.** Non rinominare le voci di `localStorage` (`manga`, `oggetti`, `chiave`, `soloQui`, `daInviare`, `ordine`, `ordineOggetti`, `mantine-color-scheme-value`), la cache `copertine` né i file dei dati e i loro campi: ci sono dispositivi e dati esistenti. Se l'utente lo chiede, si convertono i dati veri insieme alla pubblicazione, senza lasciare nel codice la lettura del formato vecchio.
- **Aggiornamenti.** La versione nuova aspetta che si tocchi "Aggiorna", in una finestra che non si può chiudere né rimandare. Finché non si aggiorna non si sincronizza (`daAggiornare()`): così una versione vecchia non riscrive dati di cui è cambiato il formato. Non far attivare il service worker da solo e non cambiargli nome o posizione: i dispositivi resterebbero bloccati sulla versione vecchia.
- La pagina pubblicata ha una Content-Security-Policy stretta (in `vite.config.ts`): niente script o stili in linea, font o immagini esterne. In sviluppo non è attiva, quindi un problema si vede solo con `npm run prove`.
- Una correzione arriva con una prova che senza di essa fallisce. Per le finestre controllare che siano visibili, non solo il loro contenuto.
- In sviluppo, con la chiave vera si modificano i dati veri, anche solo salvando un file: la pagina aperta dell'utente si ricarica col codice a metà. Prima di toccare `src/dominio/` o `src/servizi/` controllare se qualcosa risponde sulla porta 5173 e, se sì, avvisare. Per provare: "Continua senza GitHub"; se la chiave è già collegata, prima "Scollega questo dispositivo" nelle Impostazioni.

## Pubblicazione
A ogni push `.github/workflows/controlla-e-pubblica.yml` esegue tutte le prove, il telefono con WebKit (il motore di Safari). Su `main`, se passano, pubblica in circa 2 minuti.

- Si lavora direttamente su `main`: i commit restano sul PC, **è il push che pubblica**. Farlo con `npm run pubblica` e solo quando l'utente ha dato l'ok.
- Un ramo serve solo per lavori lunghi da lasciare a metà o per modifiche rischiose a `src/dominio/`, `src/servizi/` e `src/sw.js`.
- Provare con `npm run dev`, non sulla pagina pubblicata, che usa i dati veri. Fa eccezione ciò che si vede solo sull'iPhone.
- Per tornare indietro: `git revert` e di nuovo `npm run pubblica`.

Nelle finestre private di Playwright WebKit svuota la cache a ogni ricarica: le prove che la riguardano usano un profilo normale (`prove/copia-copertine.spec.ts`).

Su Windows WebKit non parte (lo blocca Smart App Control, da non disattivare): in locale il telefono è simulato con Chrome.
