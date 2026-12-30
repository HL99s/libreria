import { useState } from 'react'
import { Button, Stack } from '@mantine/core'
import { Finestra } from '../shared/Finestra'
import { finestreAperte } from '../shared/indietro'
import { aggiorna, nuovaVersione } from '../services/aggiornamento'
import { useDeposito } from '../services/deposito'

/** Versione nuova pronta: l'app non si usa finché non si tocca "Aggiorna". */
export function NuovaVersione() {
  const pronta = useDeposito(nuovaVersione)
  const occupato = useDeposito(finestreAperte) > 0
  const [aperta, setAperta] = useState(false)
  // non sopra un'altra finestra: si perderebbe ciò che si sta scrivendo. Compare appena si chiude
  if (!aperta && pronta && !occupato) setAperta(true)
  if (!aperta) return null
  return (
    <Finestra titolo="Nuova versione" chiudi={() => {}} obbligatoria>
      <Stack>
        <p>Per continuare serve la nuova versione di Libreria. Ci vuole un attimo e la collezione resta com'è.</p>
        <Button data-autofocus onClick={aggiorna}>
          Aggiorna
        </Button>
      </Stack>
    </Finestra>
  )
}
