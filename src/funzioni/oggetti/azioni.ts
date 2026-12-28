// Modifiche a Funko e LEGO con un tocco: ognuna mostra un messaggio che permette di annullarla.
import { avvisa } from '../../comuni/messaggio'
import { campiOggetto, compraOggetto, eliminaOggetto, salvaOggetto } from '../../dominio/oggetti'
import { oggi } from '../../dominio/testi'
import type { Oggetto, TipoOggetto } from '../../dominio/tipi'
import { dati } from '../../servizi/archivio'
import { cambiaOggetti, nuovoId } from '../../servizi/modifiche'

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

/** Senza data di aggiunta: di un elenco già scritto non si sa. */
export function aggiungiElenco(tipo: TipoOggetto, nuovi: { nome: string; numero: string }[]) {
  const aggiunti = Object.fromEntries(
    nuovi.map((x) => [nuovoId(), salvaOggetto(undefined, tipo, { ...campiOggetto(), ...x })]),
  )
  cambiaOggetti(() => aggiunti)
  avvisa(nuovi.length === 1 ? 'Aggiunto: ' + nuovi[0].nome : `Aggiunti: ${nuovi.length}`, () =>
    cambiaOggetti((o) => Object.fromEntries(Object.keys(aggiunti).map((id) => [id, eliminaOggetto(o[id], true)]))),
  )
}
