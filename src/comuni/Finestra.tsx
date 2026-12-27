import type { ReactNode } from 'react'
import { Modal } from '@mantine/core'
import { usePc } from './schermo'

interface Props {
  titolo: string
  chiudi: () => void
  /** Contiene campi da compilare: sul telefono occupa tutto lo schermo e un clic fuori non la chiude. */
  modulo?: boolean
  children: ReactNode
}

/** Finestra sopra la pagina: è aperta finché esiste. */
export function Finestra({ titolo, chiudi, modulo = false, children }: Props) {
  const piena = !usePc() && modulo
  return (
    <Modal
      opened
      onClose={chiudi}
      centered
      closeOnClickOutside={!modulo}
      fullScreen={piena}
      title={titolo}
      styles={{
        title: { fontWeight: 750, fontSize: 20 },
        // la parte alta è coperta da ora e batteria
        ...(piena && {
          header: { top: 'var(--alto)' },
          content: { paddingTop: 'var(--alto)', paddingBottom: 'env(safe-area-inset-bottom)' },
        }),
      }}
    >
      {children}
    </Modal>
  )
}
