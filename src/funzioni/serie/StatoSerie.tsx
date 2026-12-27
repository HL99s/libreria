import { useState } from 'react'
import { Stack, Switch } from '@mantine/core'
import { Conferma } from '../../comuni/Conferma'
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
          description='Compare nel filtro "Da finire" e i volumi saltati vanno in "Da comprare".'
          checked={!!s.segui}
          onChange={(e) => salva({ segui: e.currentTarget.checked })}
        />
      )}
      {conferma && (
        <Conferma
          titolo="Ci sono volumi saltati"
          no="Annulla"
          si="Segna come completa"
          chiudi={() => setConferma(false)}
          conferma={() => {
            salva({ conclusa: true })
            setConferma(false)
          }}
        >
          {saltati.length === 1 ? 'Manca il volume' : 'Mancano i volumi'} {inTesto(saltati)}. Vuoi segnare lo stesso la
          serie come completa?
        </Conferma>
      )}
    </Stack>
  )
}
