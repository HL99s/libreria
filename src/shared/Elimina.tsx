import { useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { Conferma } from './Conferma'

interface Props {
  /** La scritta del pulsante, es. "Elimina serie". */
  nome: string
  domanda: string
  /** Cosa si elimina. */
  children: ReactNode
  elimina: () => void
}

/** In fondo alla pagina di ciò che si elimina, lontano dai comandi di ogni giorno. Chiede sempre conferma. */
export function Elimina({ nome, domanda, children, elimina }: Props) {
  const [aperta, setAperta] = useState(false)
  return (
    <>
      <Button
        variant="subtle"
        color="red"
        c="var(--rosso-testo)"
        mih={44}
        ml={-12}
        px={12}
        leftSection={<IconTrash size={18} aria-hidden="true" />}
        onClick={() => setAperta(true)}
      >
        {nome}
      </Button>
      {aperta && (
        <Conferma
          titolo={domanda}
          no="Annulla"
          si="Elimina"
          perde
          chiudi={() => setAperta(false)}
          conferma={() => {
            // la finestra va chiusa prima: finché è aperta "Indietro" chiuderebbe solo quella
            flushSync(() => setAperta(false))
            elimina()
          }}
        >
          {children}
        </Conferma>
      )}
    </>
  )
}
