// Modifiche con un tocco solo: ognuna mostra un messaggio che permette di annullarla.
import { avvisa } from '../../comuni/messaggio'
import { annullaVolumi, compra, elimina, possedute, salvaVolume } from '../../dominio/serie'
import { senzaTipo } from '../../dominio/tipo'
import { REGULAR, type Serie } from '../../dominio/tipi'
import { dati } from '../../servizi/archivio'
import { cambia } from '../../servizi/modifiche'

function cambiaVolumi(id: string, f: (s: Serie) => Serie, testo: string) {
  const prima = dati.get().serie[id]
  cambia(id, f)
  const dopo = dati.get().serie[id]
  if (dopo !== prima) avvisa(testo, () => cambia(id, (x) => annullaVolumi(x, prima, dopo)))
}

export const segnaVolume = (id: string, n: number) =>
  cambiaVolumi(id, (s) => compra(s, n, REGULAR), `Volume ${n} segnato`)

/** Segna come regular i volumi da `da` ad `a`; quelli che si hanno già non cambiano. */
export const segnaIntervallo = (id: string, da: number, a: number) =>
  cambiaVolumi(
    id,
    (s) => {
      const ho = new Set(possedute(s))
      let x = s
      for (let n = da; n <= a; n++) if (!ho.has(n)) x = compra(x, n, REGULAR)
      return x
    },
    da === a ? `Volume ${da} segnato` : `Volumi ${da}-${a} segnati`,
  )

export function segnaComprato(id: string, n: number, e: string) {
  const titolo = senzaTipo(dati.get().serie[id].titolo)
  cambiaVolumi(id, (s) => compra(s, n, e), `${titolo} ${n}${e === REGULAR ? '' : ' ' + e} comprato`)
}

/** `aperta` = la serie come la si vede: si tolgono solo quelle edizioni. */
export const togliVolume = (id: string, n: number, voglio: string[], aperta: Serie) =>
  cambiaVolumi(id, (s) => salvaVolume(s, n, { ho: '', voglio: voglio.join(',') }, false, aperta), `Volume ${n} tolto`)

export function eliminaSerie(id: string) {
  const titolo = senzaTipo(dati.get().serie[id].titolo)
  cambia(id, (x) => elimina(x, true))
  avvisa(titolo + ' eliminata', () => cambia(id, (x) => elimina(x, false)))
}
