// Modifiche con un tocco solo: ognuna mostra un messaggio che permette di annullarla.
import { avvisa } from '../../shared/messaggio'
import {
  annullaVolumi,
  compra,
  edizioni,
  elimina,
  nonVoglia,
  rinomina,
  segnaExtra,
  togli,
  voglia,
} from '../../domain/serie'
import { conE } from '../../domain/situazione'
import { inTesto } from '../../domain/testi'
import { REGULAR, type Serie } from '../../domain/tipi'
import { senzaTipo } from '../../domain/tipoSerie'
import { dati } from '../../services/archivio'
import { cambia } from '../../services/modifiche'

function cambiaVolumi(id: string, f: (s: Serie) => Serie, testo: string) {
  const prima = dati.get().serie[id]
  cambia(id, f)
  const dopo = dati.get().serie[id]
  const annulla = () => cambia(id, (x) => annullaVolumi(x, prima, dopo))
  if (dopo !== prima) avvisa(testo, annulla)
  return annulla
}

const unici = <T>(l: T[]) => [...new Set(l)]

/** Numeri ed edizioni che entrano nella collezione, o tra quelli da comprare. Si annullano tutti insieme. */
export function aggiungiVolumi(id: string, voci: [number, string][], dove: 'ho' | 'voglio' = 'ho') {
  const numeri = unici(voci.map(([n]) => n))
  const speciali = unici(voci.map(([, e]) => e)).filter((e) => e !== REGULAR)
  const [nome, fine] = numeri.length === 1 ? ['Volume', 'o'] : ['Volumi', 'i']
  const fatto = dove === 'ho' ? `segnat${fine}` : `aggiunt${fine} a "Da comprare"`
  const metti = dove === 'ho' ? compra : voglia
  return cambiaVolumi(
    id,
    (s) => voci.reduce((x, [n, e]) => metti(x, n, e), s),
    [nome, conE(inTesto(numeri)), conE(speciali.join(', ')), fatto].filter(Boolean).join(' '),
  )
}
export const segnaVolume = (id: string, n: number, e = REGULAR) => aggiungiVolumi(id, [[n, e]])

/** Restituisce la funzione che annulla. */
export function segnaComprato(id: string, n: number, e: string) {
  const { titolo } = dati.get().serie[id]
  return cambiaVolumi(id, (s) => compra(s, n, e), `Comprato: ${senzaTipo(titolo)} ${n}${e === REGULAR ? '' : ' ' + e}`)
}

/** Toglie un'edizione; se è l'unica il volume non c'è più. */
export function togliVolume(id: string, n: number, e: string) {
  const s = dati.get().serie[id]
  const dopo = togli(s, n, e)
  const cosa = edizioni(dopo, n).length ? `Volume ${n} ${e} tolto` : `Volume ${n} tolto`
  const nonCompleta = s.conclusa && !dopo.conclusa ? '. La serie non è più completa.' : ''
  cambiaVolumi(id, (x) => togli(x, n, e), cosa + nonCompleta)
}

export const nonVogliVolume = (id: string, n: number, e: string) =>
  cambiaVolumi(id, (s) => nonVoglia(s, n, e), `Volume ${n}${e === REGULAR ? '' : ' ' + e} tolto da "Da comprare"`)

export const aggiungiExtra = (id: string, nomi: string[]) =>
  cambiaVolumi(
    id,
    (s) => nomi.reduce((x, e) => segnaExtra(x, e, true), s),
    `${nomi.length === 1 ? 'Aggiunto' : 'Aggiunti'} agli extra: ${nomi.join(', ')}`,
  )

export const togliExtra = (id: string, e: string) =>
  cambiaVolumi(id, (s) => segnaExtra(s, e, false), `Tolto dagli extra: ${e}`)

/** `n` è '' per gli extra. */
export const rinominaEtichetta = (id: string, n: number | '', da: string, a: string) =>
  cambiaVolumi(id, (s) => rinomina(s, n, da, a), `${n ? `Volume ${n}: ` : ''}${da} ora è ${a}`)

export function eliminaSerie(id: string) {
  const { titolo } = dati.get().serie[id]
  cambia(id, (x) => elimina(x, true))
  avvisa('Serie eliminata: ' + senzaTipo(titolo), () => cambia(id, (x) => elimina(x, false)))
}
