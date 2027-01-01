import { elencoOggetti } from '../domain/oggetti'
import { elenco } from '../domain/serie'
import type { TipoOggetto } from '../domain/tipi'
import type { Tipo } from '../domain/tipoSerie'
import { dati } from '../services/archivio'
import { deposito, useDeposito } from '../services/deposito'

/** Indirizzo dell'ultima collezione aperta, con ricerca e filtri: ci si torna passando da un'altra pagina. */
export const ultimaCollezione = deposito('/')

/** Le serie non eliminate, tutte o di una collezione, in ordine di titolo. */
export const useVoci = (tipo?: Tipo) => elenco(useDeposito(dati), tipo)
/** Funko e LEGO non eliminati, compresi quelli da comprare, in ordine di nome. */
export const useOggetti = (tipo?: TipoOggetto) => elencoOggetti(useDeposito(dati), tipo)
export const useSerie = (id: string) => {
  const s = useDeposito(dati).serie[id]
  return s && !s.eliminata ? s : undefined
}
export const useOggetto = (id: string) => {
  const o = useDeposito(dati).oggetti?.[id]
  return o && !o.eliminato ? o : undefined
}
