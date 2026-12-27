import { elenco } from '../dominio/serie'
import { dati } from '../servizi/archivio'
import { useDeposito } from '../servizi/deposito'

/** Tutte le serie non eliminate, in ordine di titolo. */
export const useVoci = () => elenco(useDeposito(dati))
export const useSerie = (id: string) => {
  const s = useDeposito(dati).serie[id]
  return s && !s.eliminata ? s : undefined
}
