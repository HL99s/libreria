// Ciò che si è appena segnato come comprato: resta al suo posto in "Da comprare", anche aprendo una scheda e tornando.
import { deposito } from '../../services/deposito'

export interface Comprato {
  id: string
  n: number
  e: string
  annulla: () => void
}
export const volumiComprati = deposito<Comprato[]>([])
/** Per ogni Funko o LEGO, la funzione che annulla. */
export const oggettiComprati = deposito<Record<string, () => void>>({})

/** Passando a un'altra sezione l'elenco si riordina. */
export function dimenticaSpunte() {
  volumiComprati.set([])
  oggettiComprati.set({})
}
