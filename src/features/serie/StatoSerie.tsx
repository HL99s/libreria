import { useState } from 'react'
import { Stack, Switch } from '@mantine/core'
import { Conferma } from '../../shared/Conferma'
import { campiDi, completa, mancanti, possedute, salvaSerie, type CampiSerie } from '../../domain/serie'
import { conE } from '../../domain/situazione'
import { inTesto } from '../../domain/testi'
import type { Serie } from '../../domain/tipi'
import { cambia } from '../../services/modifiche'

/** Completa e seguita: lo decide l'utente. Con volumi saltati "completa" chiede conferma. */
export function StatoSerie({ id, serie: s }: { id: string; serie: Serie }) {
  const [conferma, setConferma] = useState(false)
  const tutta = completa(s)
  const vuota = !possedute(s).length
  const saltati = mancanti(s)
  const salva = (campi: Partial<CampiSerie>) => cambia(id, (x) => salvaSerie(x, { ...campiDi(x), ...campi }))

  return (
    <Stack>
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
      {/* disattivato, non nascosto: la pagina si accorcerebbe e l'altro interruttore si sposterebbe sotto il dito */}
      <Switch
        label="Sto completando questa serie"
        description='Compare nel filtro "Da finire" e i volumi saltati vanno in "Da comprare".'
        disabled={tutta}
        checked={!tutta && !!s.segui}
        onChange={(e) => salva({ segui: e.currentTarget.checked })}
      />
      {conferma && (
        <Conferma
          titolo={saltati.length === 1 ? "C'è un volume saltato" : 'Ci sono volumi saltati'}
          no="Annulla"
          si="Segna come completa"
          chiudi={() => setConferma(false)}
          conferma={() => {
            salva({ conclusa: true })
            setConferma(false)
          }}
        >
          {saltati.length === 1 ? 'Manca il volume' : 'Mancano i volumi'} {conE(inTesto(saltati))}. Vuoi segnare lo
          stesso la serie come completa?
        </Conferma>
      )}
    </Stack>
  )
}
