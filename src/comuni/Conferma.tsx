import type { ReactNode } from 'react'
import { Button, Group, Stack } from '@mantine/core'
import { Finestra } from './Finestra'

interface Props {
  titolo: string
  children: ReactNode
  /** Testi dei due pulsanti. */
  no: string
  si: string
  chiudi: () => void
  conferma: () => void
}

/** Domanda prima di un'azione da non fare per sbaglio. */
export function Conferma({ titolo, children, no, si, chiudi, conferma }: Props) {
  return (
    <Finestra titolo={titolo} chiudi={chiudi}>
      <Stack>
        <p>{children}</p>
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={chiudi}>
            {no}
          </Button>
          <Button onClick={conferma}>{si}</Button>
        </Group>
      </Stack>
    </Finestra>
  )
}
