// Rilegge una copia esportata. Un file rovinato o di altro genere si rifiuta per intero: una sola voce sbagliata
// impedirebbe all'app di aprirsi, e saltarla farebbe perdere dati senza accorgersene.
import { codici, NOMI_COLLEZIONI, parte, type Archivio, type Collezione } from './collezioni'
import { elencoOggetti } from './oggetti'
import { inBreve } from './riepilogo'
import { differenzeInParole, differenzeOggetto, ripristinaOggetto, ripristinaSerie } from './ripristino'
import { attive, elenco } from './serie'
import { MAPPE, type Dati, type Mappa, type Oggetto, type Serie } from './tipi'
import { tipoDi } from './tipoSerie'
import { unisci } from './unione'

/** Errore con un messaggio da mostrare così com'è. */
export class FileNonValido extends Error {}

type Voce = Record<string, unknown>
const voce = (x: unknown): x is Voce => !!x && typeof x === 'object' && !Array.isArray(x)
const manca = (x: unknown) => x === undefined || x === null
const testi = (x: Voce, ...campi: string[]) => campi.every((k) => manca(x[k]) || typeof x[k] === 'string')
/** Un momento che si può mostrare come data. */
const momento = (x: unknown) => typeof x === 'number' && x >= 0 && x < 8.64e15
const giorno = (x: unknown) =>
  manca(x) || x === '' || (typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)))
/** Finisce nell'indirizzo con cui la si chiede. */
const nomeFoto = (x: unknown) => manca(x) || (typeof x === 'string' && /^[\w.-]*$/.test(x))
/** Con un numero enorme l'elenco dei volumi saltati non finirebbe mai. */
const CHIAVI = { vol: /^\d{1,3}$/, ed: /^(\d{1,3})?\|/, cerca: /^(\d{1,3})?\|/ }
const mappa = (x: unknown, chiave: RegExp) =>
  voce(x) &&
  Object.entries(x).every(
    ([k, s]) =>
      chiave.test(k) && Array.isArray(s) && (s[0] === 0 || s[0] === 1) && s.length > 1 && s.slice(1).every(momento),
  )

const serieBuona = (s: unknown) =>
  voce(s) &&
  typeof s.titolo === 'string' &&
  momento(s.t) &&
  !!s.vol &&
  MAPPE.every((m) => manca(s[m]) || mappa(s[m], CHIAVI[m])) &&
  testi(s, 'altri', 'editore', 'target') &&
  (manca(s.generi) || (Array.isArray(s.generi) && s.generi.every((g) => typeof g === 'string'))) &&
  giorno(s.aggiunta) &&
  nomeFoto(s.cop)
const oggettoBuono = (o: unknown) =>
  voce(o) &&
  typeof o.nome === 'string' &&
  (o.tipo === 'funko' || o.tipo === 'lego') &&
  momento(o.t) &&
  testi(o, 'numero', 'gruppo', 'edizione', 'note') &&
  (manca(o.pezzi) || typeof o.pezzi === 'number') &&
  giorno(o.aggiunta) &&
  nomeFoto(o.cop)

const ROVINATO = 'Il file è rovinato: non è cambiato nulla.'

/** Il contenuto di un file dei dati; `undefined` se è un'altra cosa. */
export function leggiArchivio(testo: string): Archivio | undefined {
  let x: unknown
  try {
    x = JSON.parse(testo)
  } catch {
    throw new FileNonValido(ROVINATO)
  }
  if (!voce(x) || !(voce(x.serie) || voce(x.oggetti))) return
  if (x.versione !== 1)
    throw new FileNonValido("Il file è di una versione dell'app più recente. Aggiorna l'app e riprova.")
  if (!Object.values(x.serie || {}).every(serieBuona) || !Object.values(x.oggetti || {}).every(oggettoBuono))
    throw new FileNonValido(ROVINATO)
  return x as unknown as Archivio
}

/** I dati di una copia. `presenti` = le collezioni che contiene: l'esportazione non scrive quelle vuote. */
export function daArchivi(archivi: Archivio[]): { dati: Dati; presenti: Collezione[] } {
  const dati = archivi.reduce<Dati>((d, a) => unisci(d, a), { versione: 1, serie: {} })
  return { dati, presenti: NOMI_COLLEZIONI.filter((c) => codici(parte(dati, c)).length) }
}

function perVoce<T>(
  ora: Record<string, T> = {},
  poi: Record<string, T> = {},
  resta: (x: T) => boolean,
  f: (o: T | undefined, p: T | undefined) => T | undefined,
) {
  const u = { ...ora }
  for (const id of new Set([...Object.keys(ora), ...Object.keys(poi)])) {
    if (!poi[id] && resta(ora[id])) continue
    const x = f(ora[id], poi[id])
    if (x) u[id] = x
  }
  return u
}

/**
 * La collezione torna com'è nella copia; quelle non `presenti` restano come sono. Ciò che cambia ha un momento nuovo,
 * altrimenti un'altra scheda aperta rimetterebbe ciò che c'era.
 */
export function sostituisci(ora: Dati, copia: Dati, presenti: Collezione[] = NOMI_COLLEZIONI): Dati {
  // con momenti nuovi ogni volume occuperebbe di più, e qui non c'è nulla su cui vincere
  if (!codici(ora).length && !Object.keys(ora.oggetti || {}).length) return copia
  const resta = (c: Collezione) => !presenti.includes(c)
  const oggetti = perVoce<Oggetto>(ora.oggetti, copia.oggetti, (o) => resta(o.tipo), ripristinaOggetto)
  return {
    versione: 1,
    serie: perVoce<Serie>(ora.serie, copia.serie, (s) => resta(tipoDi(s)), ripristinaSerie),
    ...(Object.keys(oggetti).length && { oggetti }),
  }
}

/** Cosa sparisce o cambia, di ciò che si vede, passando da `ora` a `poi`. */
export function cosaCambia(ora: Dati, poi: Dati) {
  const via: Dati = { versione: 1, serie: {}, oggetti: {} }
  let cambiate = 0
  let volumi = 0
  const persi = (a?: Mappa, b?: Mappa) => {
    const restano = new Set(attive(b))
    return attive(a).filter((k) => !restano.has(k)).length
  }
  for (const [id, s] of elenco(ora)) {
    const p = poi.serie[id]
    if (!p || p.eliminata) via.serie[id] = s
    else {
      cambiate += +(differenzeInParole(s, p).length > 0)
      volumi += persi(s.vol, p.vol) + persi(s.ed, p.ed)
    }
  }
  for (const [id, o] of elencoOggetti(ora)) {
    const p = poi.oggetti?.[id]
    if (!p || p.eliminato) via.oggetti![id] = o
    else cambiate += +(differenzeOggetto(o, p).length > 0)
  }
  /** `via` in parole, vuoto se non sparisce nulla; `volumi` = quelli tolti dalle serie che restano. */
  return { via: inBreve(via), cambiate, volumi }
}
