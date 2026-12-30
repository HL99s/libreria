// Modifiche a Funko e LEGO con un tocco: ognuna mostra un messaggio che permette di annullarla.
import { avvisa } from '../../shared/messaggio'
import { compraOggetto, eliminaOggetto } from '../../domain/oggetti'
import { oggi } from '../../domain/testi'
import type { Oggetto } from '../../domain/tipi'
import { dati } from '../../services/archivio'
import { cambiaOggetti } from '../../services/modifiche'

const leggi = (id: string) => dati.get().oggetti![id]
export const cambiaOggetto = (id: string, f: (o: Oggetto) => Oggetto) => cambiaOggetti((o) => ({ [id]: f(o[id]) }))

export function eliminaConAvviso(id: string) {
  cambiaOggetto(id, (o) => eliminaOggetto(o, true))
  avvisa('Eliminato: ' + leggi(id).nome, () => cambiaOggetto(id, (o) => eliminaOggetto(o, false)))
}

/** Restituisce la funzione che annulla. */
export function segnaOggettoComprato(id: string) {
  const prima = leggi(id).aggiunta
  cambiaOggetto(id, (o) => compraOggetto(o, true, oggi()))
  const annulla = () => cambiaOggetto(id, (o) => compraOggetto(o, false, prima))
  avvisa('Comprato: ' + leggi(id).nome, annulla)
  return annulla
}
