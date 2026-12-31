# Libreria

App personale per quattro collezioni (manga, light novel, Funko Pop e LEGO), usata da PC e iPhone. React, TypeScript, Vite e Mantine, senza server: la pagina è su GitHub Pages, i dati in un repository privato a parte (`libreria-dati`), letto e scritto dal browser con le API di GitHub. Codice, commenti e testi sono in italiano.

Qui ci sono solo le regole da rispettare in ogni sessione; spiegazioni e dettagli stanno nelle note. Comandi: `README.md`. La documentazione è nel vault Obsidian, in `Documents\Obsidian\Home\20 - Progetti in corso\Libreria`.

## Documentazione nel vault

| Nota | Leggerla prima di |
| --- | --- |
| `Libreria` | Iniziare un lavoro nuovo: indice e cose da fare |
| `Diario/Libreria AAAA-MM-GG` | Riprendere un lavoro: cosa è stato fatto quel giorno. Basta la più recente |
| `Libreria - Decisioni` | Proporre o cambiare una funzione: scelte fatte e idee scartate |
| `Libreria - Funzionamento` | Cambiare ciò che l'app fa |
| `Libreria - Architettura` | Cercare dove sta qualcosa, aggiungere o spostare file |
| `Libreria - Dati e sincronizzazione` | Toccare `src/domain/`, `src/services/`, `src/sw.js` o i dati veri |
| `Libreria - Interfaccia` | Toccare componenti, stili o finestre |
| `Libreria - Prove e pubblicazione` | Scrivere prove o cambiare comandi e pubblicazione |
| `Libreria - Se si rompe` | Affrontare un guasto o un ripristino |
| `Libreria - Foto e copertine` | Cambiare foto; i siti sono in `Trovare foto nitide per la collezione` |

- Leggere solo le note che servono al lavoro, e aggiornarle nello stesso lavoro in cui cambia il codice, senza aspettare che lo chieda l'utente. Se non concordano vale il codice.
- Prima di modificarne una: *Come si tiene aggiornata*, nella nota `Libreria`.
- Se il vault non è raggiungibile (altro PC, sessione nel cloud), dirlo e indicare cosa andrebbe aggiornato.

## Dati
- **Il repository è pubblico.** Mai chiavi, dati veri della collezione o copertine, nemmeno nelle prove: usare la collezione inventata.
- **Non perdere dati:**
  - `serie.ts`, `oggetti.ts` e `unione.ts` restituiscono sempre oggetti nuovi, e i campi sconosciuti vanno conservati.
  - Ogni modifica passa da `cambia()` o `cambiaOggetti()` e aggiorna il suo momento `t` con `dopo()`, altrimenti un altro dispositivo la annulla.
  - La data in cui un volume è entrato si legge con `entrato()`, mai da `t`.
  - Si elimina con `eliminata: true` (`eliminato` per Funko e LEGO), mai togliendo la voce.
  - Una finestra aperta può avere dati superati: al salvataggio applicare solo le differenze rispetto all'apertura (`salvaSerie`, `salvaOggetto`).
  - "Annulla" sui volumi usa `annullaVolumi`, non rimette mai la serie di prima.
  - Il nome di una copertina non si riusa mai.
- **Backup.** Prima di modificare i dati veri eseguire sempre `npm run copia`. `npm run ripristina` scrive su `libreria-dati`: lo conferma l'utente. Per provarli usare un repository finto, con le variabili `LIBRERIA_DATI` e `LIBRERIA_BACKUP`.
- **Compatibilità.** Non rinominare le voci di `localStorage`, la cache `copertine` né i file dei dati e i loro campi: ci sono dispositivi e dati esistenti. Se l'utente lo chiede, si convertono i dati veri insieme alla pubblicazione, senza lasciare nel codice la lettura del formato vecchio: prima controllare con lui che ogni dispositivo sia aggiornato, perché una versione vecchia può ancora sincronizzare.
- **Aggiornamenti.** La versione nuova aspetta che si tocchi "Aggiorna", in una finestra che non si può chiudere né rimandare; fino ad allora non si sincronizza (`daAggiornare()`). Non far attivare il service worker da solo e non cambiargli nome o posizione: i dispositivi resterebbero bloccati sulla versione vecchia.
- **Sviluppo.** Con la chiave vera si modificano i dati veri, anche solo salvando un file. Prima di toccare `src/domain/` o `src/services/` controllare se qualcosa risponde sulla porta 5173 e, se sì, avvisare. Per provare: la demo, `localhost:5173/?demo`, che non tocca nulla di vero. `src/demo/barriera.ts` deve restare la prima importazione di `main.tsx`, e non importare servizi.

## Codice
- Una correzione arriva con una prova che senza di essa fallisce. Le prove stanno solo in `test/unit/` (`npm test`) e `test/browser/` (`npm run prove`): altrove non verrebbero eseguite.
- Le cartelle di struttura hanno nomi in inglese; quelle delle pagine in `src/features/`, i file e il codice restano in italiano. Le dipendenze tra gli strati le controlla Oxlint.
- La pagina pubblicata ha una Content-Security-Policy stretta, che in sviluppo non è attiva: i limiti sono in `Libreria - Interfaccia`, un problema si vede solo con `npm run prove`.
- Smart App Control può bloccare Oxlint e WebKit su Windows: non disattivarlo. Li esegue GitHub.

## Pubblicazione
- Si lavora direttamente su `main`: i commit restano sul PC, **è il push che pubblica**. Farlo con `npm run pubblica` e solo quando l'utente ha dato l'ok.
- Un ramo serve solo per lavori lunghi da lasciare a metà o per modifiche rischiose a `src/domain/`, `src/services/` e `src/sw.js`.
- Provare con `npm run dev`, non sulla pagina pubblicata, che usa i dati veri. Fa eccezione ciò che si vede solo sull'iPhone.
