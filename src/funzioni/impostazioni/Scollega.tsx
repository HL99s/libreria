import { useEffect, useState } from 'react'
import { Button, Group, Stack, Text } from '@mantine/core'
import { Finestra } from '../../comuni/Finestra'
import { dati, scollega } from '../../servizi/archivio'
import { useDeposito } from '../../servizi/deposito'
import { daInviare } from '../../servizi/dispositivo'
import { sincronizza, stato } from '../../servizi/sincronizza'

/** Conferma prima di togliere chiave e collezione da questo dispositivo. */
export function Scollega({ chiudi }: { chiudi: () => void }) {
  // si ridisegna quando arriva una modifica o finisce un invio
  useDeposito(dati)
  useDeposito(stato)
  const [lavoro, setLavoro] = useState(false)
  const perse = daInviare.get()

  // prova a inviare subito ciò che manca: se riesce, l'avviso sparisce
  useEffect(() => {
    if (daInviare.get()) sincronizza()
  }, [])

  return (
    <Finestra titolo="Scollega questo dispositivo" chiudi={chiudi}>
      <Stack>
        <p>
          Da questo browser vengono tolte la chiave e la copia della collezione. Su GitHub e sugli altri dispositivi non
          cambia nulla. Per ricollegarti servirà di nuovo la chiave.
        </p>
        <Text role="alert" c="var(--rosso-testo)">
          {perse && 'Ci sono modifiche non ancora inviate a GitHub: se scolleghi ora le perdi.'}
        </Text>
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={chiudi}>
            Annulla
          </Button>
          <Button
            color="red.8"
            loading={lavoro}
            onClick={() => {
              setLavoro(true)
              scollega()
            }}
          >
            {perse ? 'Scollega e perdi le modifiche' : 'Scollega'}
          </Button>
        </Group>
      </Stack>
    </Finestra>
  )
}
