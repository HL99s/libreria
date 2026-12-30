import { deposito, useDeposito } from '../services/deposito'

export interface Messaggio {
  testo: string
  annulla: () => void
}
const messaggio = deposito<Messaggio | null>(null)

/** Mostra la conferma di una modifica, con "Annulla". */
export const avvisa = (testo: string, annulla: () => void) => messaggio.set({ testo, annulla })
export const chiudiMessaggio = () => messaggio.set(null)
export const useMessaggio = () => useDeposito(messaggio)
