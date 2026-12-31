import { useState, type ReactNode } from 'react'
import { Button, Group, Stack } from '@mantine/core'
import { Esporta } from './Esporta'
import { Finestra } from './Finestra'

interface Props {
  titolo: string
  children: ReactNode
  /** Testi dei due pulsanti. */
  no: string
  si: string
  /** Confermando si perde qualcosa: il pulsante è rosso. */
  perde?: boolean
  /** Si perde la collezione, che è solo qui: da qui se ne può fare prima una copia. */
  esportabile?: boolean
  chiudi: () => void
  conferma: () => void
}

/** Domanda prima di un'azione da non fare per sbaglio. */
export function Conferma({ titolo, children, no, si, perde = false, esportabile, chiudi, conferma }: Props) {
  const [esporta, setEsporta] = useState(false)
  return (
    <Finestra titolo={titolo} chiudi={chiudi} coperta={esporta}>
      <Stack>
        <p>{children}</p>
        {esportabile && (
          <Button variant="default" onClick={() => setEsporta(true)}>
            Esporta prima la collezione
          </Button>
        )}
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={chiudi}>
            {no}
          </Button>
          <Button color={perde ? 'red.9' : undefined} onClick={conferma}>
            {si}
          </Button>
        </Group>
      </Stack>
      {esporta && <Esporta chiudi={() => setEsporta(false)} />}
    </Finestra>
  )
}
