import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, Group, Stack, Text } from '@mantine/core'
import type { useSceltaCopertina } from './CampoCopertina'
import { useAvvisaUscita } from './campo'
import { Conferma } from './Conferma'
import { Finestra, Fondo } from './Finestra'
import stile from './Modulo.module.css'

interface Props {
  titolo: string
  /** Si aggiunge qualcosa, invece di cambiarlo. */
  nuovo: boolean
  larga?: boolean
  /** Un campo non è più com'era all'apertura. La copertina è controllata qui. */
  cambiato: boolean
  copertina: ReturnType<typeof useSceltaCopertina>
  salva: () => Promise<void>
  /** Chiude davvero: la domanda su ciò che non è salvato la fa il modulo. */
  chiudi: () => void
  children: ReactNode
}

/** Finestra con i dati di una voce da salvare. Uscendo con qualcosa di cambiato chiede conferma. */
export function Modulo({ titolo, nuovo, larga, cambiato, copertina, salva, chiudi, children }: Props) {
  const [uscita, setUscita] = useState(false)
  const daSalvare = cambiato || copertina.cambiata
  useAvvisaUscita(daSalvare)

  function invia(e: FormEvent) {
    e.preventDefault()
    if (!copertina.occupata) void salva()
  }

  return (
    <Finestra
      titolo={titolo}
      chiudi={() => (daSalvare ? setUscita(true) : chiudi())}
      modulo
      larga={larga}
      coperta={uscita}
    >
      <form onSubmit={invia}>
        <Stack>
          <fieldset className={stile.campi} disabled={copertina.invio}>
            {children}
          </fieldset>
          <Fondo>
            <Text role="alert" mb="xs" c="var(--rosso-testo)" hidden={!copertina.guasto}>
              {copertina.guasto}
            </Text>
            <Group justify="flex-end">
              <Button type="submit" loading={copertina.occupata}>
                {nuovo ? 'Aggiungi' : 'Salva'}
              </Button>
            </Group>
          </Fondo>
        </Stack>
      </form>
      {uscita && (
        <Conferma
          titolo="Modifiche non salvate"
          no="Continua a modificare"
          si="Esci senza salvare"
          perde
          chiudi={() => setUscita(false)}
          conferma={chiudi}
        >
          Se esci ora perdi quello che hai cambiato.
        </Conferma>
      )}
    </Finestra>
  )
}
