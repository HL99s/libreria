import { aggiorna, nuovaVersione } from '../servizi/aggiornamento'
import { useDeposito } from '../servizi/deposito'
import stile from './NuovaVersione.module.css'

export function NuovaVersione() {
  if (!useDeposito(nuovaVersione)) return null
  return (
    <div id="nuovaVersione" className={stile.riquadro} role="status">
      <span>È disponibile una nuova versione.</span>
      <button id="aggiorna" className="pieno" onClick={aggiorna}>
        Aggiorna
      </button>
    </div>
  )
}
