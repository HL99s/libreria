import { scollega } from '../../services/archivio'
import { questo } from '../../services/dispositivo'
import { Conferma } from '../../shared/Conferma'

/** Senza GitHub la collezione è solo qui: prima di toglierla si dice che cosa si perde. */
export function Svuota({ contenuto, chiudi }: { contenuto: string; chiudi: () => void }) {
  return (
    <Conferma
      titolo="Elimina la collezione"
      no="Annulla"
      si="Elimina"
      perde
      chiudi={chiudi}
      conferma={() => void scollega()}
    >
      Da {questo()} viene tolta tutta la collezione: {contenuto}. È salvata solo qui e non si può annullare: se vuoi
      tenerne una copia, prima esportala.
    </Conferma>
  )
}
