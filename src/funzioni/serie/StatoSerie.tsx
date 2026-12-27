import { useState } from 'react'
import { Button, Group, Stack, Switch } from '@mantine/core'
import { Finestra } from '../../comuni/Finestra'
import { campiDi, completa, mancanti, possedute, salvaSerie, type CampiSerie } from '../../dominio/serie'
import { inTesto } from '../../dominio/testi'
import type { Serie } from '../../dominio/tipi'
import { cambia } from '../../servizi/modifiche'

/** Completa e seguita: lo decide l'utente. Con volumi saltati "completa" chiede conferma. */
export function StatoSerie({ id, serie: s }: { id: string; serie: Serie }) {
  const [conferma, setConferma] = useState(false)
  const tutta = completa(s)
  const vuota = !possedute(s).length
  const saltati = mancanti(s)
  const salva = (campi: Partial<CampiSerie>) => cambia(id, (x) => salvaSerie(x, { ...campiDi(x), ...campi }))

  return (
    <Stack mt="lg">
      <Switch
        label="Serie completa"
        description={vuota ? 'Segna prima i volumi che hai.' : 'Attivalo se è conclusa e hai tutti i volumi.'}
        disabled={vuota}
        checked={tutta}
        onChange={() => {
          if (!tutta && saltati.length) setConferma(true)
          else salva({ conclusa: !tutta })
        }}
      />
      {!tutta && (
        <Switch
          label="Sto completando questa serie"
          description='Compare nel filtro "In completamento" e i volumi saltati vanno in "Da comprare".'
          checked={!!s.segui}
          onChange={(e) => salva({ segui: e.currentTarget.checked })}
        />
      )}
      {conferma && (
        <Finestra titolo="Ci sono volumi saltati" chiudi={() => setConferma(false)}>
          <Stack>
            <p>
              {saltati.length === 1 ? 'Manca il volume' : 'Mancano i volumi'} {inTesto(saltati)}. Vuoi segnare lo stesso
              la serie come completa?
            </p>
            <Group justify="flex-end" gap="xs">
              <Button variant="default" onClick={() => setConferma(false)}>
                Annulla
              </Button>
              <Button
                onClick={() => {
                  salva({ conclusa: true })
                  setConferma(false)
                }}
              >
                Segna come completa
              </Button>
            </Group>
          </Stack>
        </Finestra>
      )}
    </Stack>
  )
}
