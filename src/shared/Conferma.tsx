import type { ReactNode } from 'react'
import { Button, Group, Stack } from '@mantine/core'
import { Finestra } from './Finestra'

interface Props {
  titolo: string
  children: ReactNode
  /** Testi dei due pulsanti. */
  no: string
  si: string
  /** Confermando si perde qualcosa: il pulsante è rosso. */
  perde?: boolean
  chiudi: () => void
  conferma: () => void
}

/** Domanda prima di un'azione da non fare per sbaglio. */
export function Conferma({ titolo, children, no, si, perde = false, chiudi, conferma }: Props) {
  return (
    <Finestra titolo={titolo} chiudi={chiudi}>
      <Stack>
        <p>{children}</p>
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={chiudi}>
            {no}
          </Button>
          <Button color={perde ? 'red.9' : undefined} onClick={conferma}>
            {si}
          </Button>
        </Group>
      </Stack>
    </Finestra>
  )
}
