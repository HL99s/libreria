import { Button } from '@mantine/core'
import { aggiorna, nuovaVersione } from '../servizi/aggiornamento'
import { useDeposito } from '../servizi/deposito'
import stile from './Struttura.module.css'

export function NuovaVersione() {
  if (!useDeposito(nuovaVersione)) return null
  return (
    <div className={stile.riquadro} role="status">
      <span>È disponibile una nuova versione.</span>
      <Button onClick={aggiorna}>Aggiorna</Button>
    </div>
  )
}
