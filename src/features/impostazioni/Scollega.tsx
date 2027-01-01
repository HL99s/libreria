import { useEffect, useState } from 'react'
import { Button, Stack, Text } from '@mantine/core'
import { Finestra } from '../../shared/Finestra'
import { dati, scollega } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { daInviare, questo } from '../../services/dispositivo'
import { sincronizza, stato } from '../../services/sincronizza'

/** Conferma prima di togliere chiave e collezione da questo dispositivo. */
export function Scollega({ chiudi }: { chiudi: () => void }) {
  // si ridisegna quando arriva una modifica o finisce un invio
  useDeposito(dati)
  useDeposito(stato)
  const [lavoro, setLavoro] = useState(false)
  const perse = daInviare.get()
  // il posto dell'avviso resta anche dopo l'invio, altrimenti i pulsanti si spostano sotto il dito
  const [avvisato] = useState(perse)

  // prova a inviare subito ciò che manca: se riesce, l'avviso sparisce
  useEffect(() => {
    if (daInviare.get()) sincronizza()
  }, [])

  return (
    <Finestra titolo={`Scollega ${questo()}`} chiudi={chiudi}>
      <Stack>
        <p>
          Da {questo()} vengono tolte la chiave e la copia della collezione. Su GitHub e sugli altri dispositivi non
          cambia nulla. Per ricollegarti servirà di nuovo la chiave.
        </p>
        {/* vuoto non deve contare come una riga: resta lo spazio di una sola distanza */}
        <Text
          role="alert"
          c="var(--rosso-testo)"
          mih={avvisato ? '3.1em' : undefined}
          mt={avvisato || perse ? undefined : 'calc(-1 * var(--mantine-spacing-md))'}
        >
          {perse && 'Ci sono modifiche non ancora inviate a GitHub: se scolleghi ora, le perdi.'}
        </Text>
        <Stack gap="xs">
          <Button
            color="red.9"
            loading={lavoro}
            onClick={() => {
              setLavoro(true)
              scollega()
            }}
          >
            {perse ? 'Scollega e perdi le modifiche' : 'Scollega'}
          </Button>
          <Button variant="default" onClick={chiudi}>
            Annulla
          </Button>
        </Stack>
      </Stack>
    </Finestra>
  )
}
