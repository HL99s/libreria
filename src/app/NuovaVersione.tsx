import { useState } from 'react'
import { Button, Stack } from '@mantine/core'
import { Finestra } from '../comuni/Finestra'
import { finestreAperte } from '../comuni/indietro'
import { aggiorna, nuovaVersione } from '../servizi/aggiornamento'
import { useDeposito } from '../servizi/deposito'

/** Propone la versione nuova. Con "Più tardi" non torna fino alla prossima apertura; resta nelle Impostazioni. */
export function NuovaVersione() {
  const pronta = useDeposito(nuovaVersione)
  const occupato = useDeposito(finestreAperte) > 0
  const [fase, setFase] = useState<'attesa' | 'aperta' | 'rimandata'>('attesa')
  // non sopra un'altra finestra: si starebbe scrivendo o scegliendo qualcosa
  if (fase === 'attesa' && pronta && !occupato) setFase('aperta')
  if (fase !== 'aperta') return null
  const rimanda = () => setFase('rimandata')
  return (
    <Finestra titolo="Nuova versione" chiudi={rimanda} ferma>
      <Stack>
        <p>È pronta una nuova versione di Libreria. Aggiornare richiede un attimo e la collezione resta com'è.</p>
        <Stack gap="xs">
          <Button data-autofocus onClick={aggiorna}>
            Aggiorna
          </Button>
          <Button variant="default" onClick={rimanda}>
            Più tardi
          </Button>
        </Stack>
      </Stack>
    </Finestra>
  )
}
