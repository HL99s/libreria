// Una voce è leggibile se l'app può aprirla: una sola sbagliata le impedirebbe di partire. Qui c'è solo questo, non se i
// valori hanno senso: vale anche per i dati su GitHub, e rifiutarli per una data strana fermerebbe ogni dispositivo.
import { MAPPE, type Oggetto, type Serie } from './tipi'

type Voce = Record<string, unknown>
export const voce = (x: unknown): x is Voce => !!x && typeof x === 'object' && !Array.isArray(x)
export const manca = (x: unknown) => x === undefined || x === null
const testi = (x: Voce, ...campi: string[]) => campi.every((k) => manca(x[k]) || typeof x[k] === 'string')
/** Un momento che si può mostrare come data. */
const momento = (x: unknown) => typeof x === 'number' && x >= 0 && x < 8.64e15
/** Con un numero enorme l'elenco dei volumi saltati non finirebbe mai. */
const ENORME = /^\d{6}/
const mappa = (x: unknown) =>
  voce(x) &&
  Object.entries(x).every(
    ([k, s]) =>
      !ENORME.test(k) && Array.isArray(s) && (s[0] === 0 || s[0] === 1) && s.length > 1 && s.slice(1).every(momento),
  )

export const serieLeggibile = (s: unknown): s is Serie =>
  voce(s) &&
  typeof s.titolo === 'string' &&
  momento(s.t) &&
  !!s.vol &&
  MAPPE.every((m) => manca(s[m]) || mappa(s[m])) &&
  testi(s, 'altri', 'editore', 'target', 'aggiunta', 'cop') &&
  (manca(s.generi) || (Array.isArray(s.generi) && s.generi.every((g) => typeof g === 'string')))

export const oggettoLeggibile = (o: unknown): o is Oggetto =>
  voce(o) &&
  typeof o.nome === 'string' &&
  (o.tipo === 'funko' || o.tipo === 'lego') &&
  momento(o.t) &&
  testi(o, 'numero', 'gruppo', 'edizione', 'note', 'aggiunta', 'cop') &&
  (manca(o.pezzi) || typeof o.pezzi === 'number')
