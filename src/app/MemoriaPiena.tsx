import { Button, Stack } from '@mantine/core'
import { useDeposito } from '../services/deposito'
import { collegato, questo } from '../services/dispositivo'
import { nonSalvata } from '../services/modifiche'
import { Finestra } from '../shared/Finestra'

/** Una modifica non è stata salvata. Compare anche sopra un modulo, che resta aperto con ciò che si è scritto. */
export function MemoriaPiena() {
  const chiudi = () => nonSalvata.set(false)
  if (!useDeposito(nonSalvata)) return null
  return (
    <Finestra titolo="Modifica non salvata" chiudi={chiudi}>
      <Stack>
        <p>La memoria di {questo()} è piena. La collezione è rimasta com'era prima della modifica.</p>
        <p>
          Prova a liberare spazio sul dispositivo e a ripetere la modifica.
          {!collegato() && ' La collezione è solo qui: dalle Impostazioni puoi esportarne una copia.'}
        </p>
        <Button data-autofocus onClick={chiudi}>
          Ho capito
        </Button>
      </Stack>
    </Finestra>
  )
}
