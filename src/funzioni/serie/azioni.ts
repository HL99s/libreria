// Modifiche con un tocco solo: ognuna mostra un messaggio che permette di annullarla.
import { avvisa } from '../../comuni/messaggio'
import { annullaVolumi, compra, daPrendere, elimina, togli } from '../../dominio/serie'
import { REGULAR, type Serie } from '../../dominio/tipi'
import { dati } from '../../servizi/archivio'
import { cambia } from '../../servizi/modifiche'

function cambiaVolumi(id: string, f: (s: Serie) => Serie, testo: string) {
  const prima = dati.get().serie[id]
  cambia(id, f)
  const dopo = dati.get().serie[id]
  const annulla = () => cambia(id, (x) => annullaVolumi(x, prima, dopo))
  if (dopo !== prima) avvisa(testo, annulla)
  return annulla
}

export const segnaVolume = (id: string, n: number, e = REGULAR) =>
  cambiaVolumi(id, (s) => compra(s, n, e), `Volume ${n}${e === REGULAR ? '' : ' ' + e} segnato`)

/** Mette il volume in "Da comprare". */
export const compraVolume = (id: string, n: number) =>
  cambiaVolumi(id, (s) => daPrendere(s, n), `Volume ${n} aggiunto a "Da comprare"`)

/** Restituisce la funzione che annulla. */
export function segnaComprato(id: string, n: number, e: string) {
  const { titolo } = dati.get().serie[id]
  return cambiaVolumi(id, (s) => compra(s, n, e), `Comprato: ${titolo} ${n}${e === REGULAR ? '' : ' ' + e}`)
}

/** `aperta` = la serie come la si vede: si tolgono solo quelle edizioni. */
export const togliVolume = (id: string, n: number, aperta: Serie) =>
  cambiaVolumi(id, (s) => togli(s, n, aperta), `Volume ${n} tolto`)

export function eliminaSerie(id: string) {
  const { titolo } = dati.get().serie[id]
  cambia(id, (x) => elimina(x, true))
  avvisa('Serie eliminata: ' + titolo, () => cambia(id, (x) => elimina(x, false)))
}
