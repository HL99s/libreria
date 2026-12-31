import { scollega } from '../../services/archivio'
import { Conferma } from '../../shared/Conferma'

/** Senza GitHub la collezione è solo qui: prima di toglierla si dice che cosa si perde. */
export function Svuota({ contenuto, chiudi }: { contenuto: string; chiudi: () => void }) {
  return (
    <Conferma
      titolo="Svuota questo dispositivo"
      no="Annulla"
      si="Svuota"
      perde
      chiudi={chiudi}
      conferma={() => void scollega()}
    >
      Da questo browser viene tolta tutta la collezione: {contenuto}. È salvata solo qui e non ce n'è una copia: non si
      può annullare.
    </Conferma>
  )
}
