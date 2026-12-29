import { elencoOggetti } from '../dominio/oggetti'
import { elenco } from '../dominio/serie'
import type { TipoOggetto } from '../dominio/tipi'
import { dati } from '../servizi/archivio'
import { useDeposito } from '../servizi/deposito'

/** Tutte le serie non eliminate, in ordine di titolo. */
export const useVoci = () => elenco(useDeposito(dati))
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
