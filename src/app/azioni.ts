// Modifiche con un tocco solo: restituiscono il messaggio che permette di annullarle.
import type { Messaggio } from '../componenti/Avviso'
import { annullaCompra, attive, compra, elimina } from '../dominio/serie'
import { REGULAR } from '../dominio/tipi'
import { dati } from '../servizi/archivio'
import { cambia } from '../servizi/modifiche'

export function segnaComprato(id: string, n: number, e: string): Messaggio {
  const s = dati.get().serie[id]
  const scelto = attive(s.cerca).includes(n + '|' + e)
  cambia(id, (x) => compra(x, n, e))
  return {
    testo: `${s.titolo} ${n}${e === REGULAR ? '' : ' ' + e} comprato`,
    annulla: () => cambia(id, (x) => annullaCompra(x, n, e, scelto)),
  }
}

export function eliminaSerie(id: string): Messaggio {
  const { titolo } = dati.get().serie[id]
  cambia(id, (x) => elimina(x, true))
  return { testo: titolo + ' eliminata', annulla: () => cambia(id, (x) => elimina(x, false)) }
}
