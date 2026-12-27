import { aggiorna, nuovaVersione } from '../dati/aggiornamento'
import { usa } from '../dati/deposito'
import stile from './NuovaVersione.module.css'

export function NuovaVersione() {
  if (!usa(nuovaVersione)) return null
  return (
    <div id="nuovaVersione" className={stile.riquadro} role="status">
      <span>È disponibile una nuova versione.</span>
      <button id="aggiorna" className="pieno" onClick={aggiorna}>
        Aggiorna
      </button>
    </div>
  )
}
