# Libreria

App personale per quattro collezioni (manga, light novel, Funko Pop e LEGO), usata da PC e iPhone. React, TypeScript, Vite e Mantine, senza server: la pagina è su GitHub Pages, i dati in un repository privato a parte (`libreria-dati`), letto e scritto dal browser con le API di GitHub. Codice, commenti e testi sono in italiano.

Qui ci sono solo le regole. La documentazione è nel vault Obsidian, in `Documents\Obsidian\Home\20 - Progetti in corso\Libreria`.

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

- **Leggere** solo le note che servono al lavoro. Se una nota e il codice non concordano vale il codice: correggere la nota.
- **Modificare** la nota nello stesso lavoro in cui cambia il codice, senza aspettare che lo chieda l'utente. Descrive com'è adesso: sostituire ciò che non vale più, non aggiungere in fondo.
- **In sospeso:** le note descrivono ciò che è in `main`, anche se non è ancora online. Pubblicazioni in coda, controlli da fare sull'iPhone e misure mancanti si scrivono solo in *Da fare* di `Libreria`, con la data, mai nelle altre note.
- **Scrivere** ogni cosa in una nota sola e collegarla dalle altre. Una nota nuova solo per un argomento che non rientra in quelle esistenti: nome `Libreria - Argomento`, `area: "[[Libreria]]"`, e una riga nell'indice di `Libreria` e nella tabella qui sopra.
- **Decisioni:** aggiungere una voce con data, scelta, motivo e alternative scartate. Una decisione superata non si cancella: si segna "Superata il ..." con il rimando a quella nuova.
- **Diario:** ciò che si è fatto va nella nota di oggi, `Diario/Libreria AAAA-MM-GG`; nel diario del giorno del vault solo il rimando.
- **Eliminare:** le frasi superate si tolgono dalle note di documentazione. Una nota intera, o testo scritto dall'utente, solo dopo averlo chiesto. Le attività fatte si spuntano; si possono togliere quando sono nel diario.
- **Non scriverci** chiavi, storico dei commit o copie di codice che si leggono meglio nel file.
- In questo file si aggiunge solo una regola da rispettare in ogni sessione; spiegazioni e dettagli vanno nel vault.
- Se il vault non è raggiungibile (altro PC, sessione nel cloud), dirlo e indicare cosa andrebbe aggiornato.

## Comandi
- `npm run dev`: sviluppo su http://localhost:5173
- `npm test`: prove sulla logica dei dati
- `npm run prove`: compila ed esegue le prove nel browser. Una sola: `npx playwright test test/browser/collezione.spec.ts -g "filtri"`, dopo `npm run build`
- `npm run stile`: Oxlint e Prettier. `npm run formatta` corregge ciò che può
- `npm run controlla`: stile e tutte le prove
- `npm run pubblica`: stile, tutte le prove e, se passano, push su `main`. Vuole tutto già in un commit
- `npm run copia`: copia i dati veri in `Documents\Backup\Libreria`. `npm run ripristina` scrive su `libreria-dati`: lo conferma l'utente. Per provarli usare un repository finto con le variabili `LIBRERIA_DATI` e `LIBRERIA_BACKUP`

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
- **Backup.** Prima di modificare i dati veri eseguire sempre `npm run copia`.
- **Compatibilità.** Non rinominare le voci di `localStorage`, la cache `copertine` né i file dei dati e i loro campi: ci sono dispositivi e dati esistenti. Se l'utente lo chiede, si convertono i dati veri insieme alla pubblicazione, senza lasciare nel codice la lettura del formato vecchio: prima controllare con lui che ogni dispositivo sia aggiornato, perché una versione vecchia può ancora sincronizzare.
- **Aggiornamenti.** La versione nuova aspetta che si tocchi "Aggiorna", in una finestra che non si può chiudere né rimandare; fino ad allora non si sincronizza (`daAggiornare()`). Non far attivare il service worker da solo e non cambiargli nome o posizione: i dispositivi resterebbero bloccati sulla versione vecchia.
- **Sviluppo.** Con la chiave vera si modificano i dati veri, anche solo salvando un file. Prima di toccare `src/domain/` o `src/services/` controllare se qualcosa risponde sulla porta 5173 e, se sì, avvisare. Per provare: "Continua senza GitHub"; se la chiave è già collegata, prima "Scollega questo dispositivo" nelle Impostazioni.

## Codice e interfaccia
- Le dipendenze vanno in un verso solo: `app` → `features` → `shared` → `services` → `domain`. Tra funzioni si possono importare solo `serie` e `oggetti`.
- Le cartelle di struttura hanno nomi in inglese; quelle delle pagine in `src/features/`, i file e il codice restano in italiano.
- La pagina pubblicata ha una Content-Security-Policy stretta: niente script o stili in linea, font o immagini esterne. In sviluppo non è attiva: un problema si vede solo con `npm run prove`.
- Per la CSP, in Mantine non usare le proprietà di stile con valori diversi per larghezza (`mt={{ base: 10, md: 20 }}`), `Grid`, `SimpleGrid`, `visibleFrom` e `hiddenFrom`: usare CSS Modules.
- Ogni finestra si chiude con "Indietro" (`useChiudiConIndietro`, già in `Finestra`) e non cambia misura mentre è aperta. In "Da comprare" niente deve spostarsi sotto il dito.
- Le prove stanno solo in `test/unit/` (`.test.ts`, con `npm test`) e `test/browser/` (`.spec.ts`, con `npm run prove`): altrove non verrebbero eseguite.
- Una correzione arriva con una prova che senza di essa fallisce. Per le finestre controllare che siano visibili, non solo il loro contenuto.
- Smart App Control può bloccare Oxlint e WebKit su Windows: non disattivarlo. Li esegue GitHub.

## Pubblicazione
- Si lavora direttamente su `main`: i commit restano sul PC, **è il push che pubblica**. Farlo con `npm run pubblica` e solo quando l'utente ha dato l'ok.
- Un ramo serve solo per lavori lunghi da lasciare a metà o per modifiche rischiose a `src/domain/`, `src/services/` e `src/sw.js`.
- Provare con `npm run dev`, non sulla pagina pubblicata, che usa i dati veri. Fa eccezione ciò che si vede solo sull'iPhone.
- Per tornare indietro: `git revert` e di nuovo `npm run pubblica`.
