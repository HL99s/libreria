import type { ReactNode } from 'react'
import { Modal } from '@mantine/core'
import { useChiudiConIndietro } from './indietro'
import stile from './Finestra.module.css'
import { usePc } from './schermo'

interface Props {
  titolo: string
  chiudi: () => void
  /** Contiene campi da compilare: sul telefono occupa tutto lo schermo e un clic fuori non la chiude. */
  modulo?: boolean
  /** Ha un'altra finestra sopra: Esc deve chiudere solo quella. */
  coperta?: boolean
  /** Compare da sola: un tocco fuori, dato alla pagina un attimo prima, non deve chiuderla. */
  ferma?: boolean
  children: ReactNode
}

/** I pulsanti in fondo a una finestra: sempre visibili, anche quando il resto scorre. */
export const Fondo = ({ children }: { children: ReactNode }) => <div className={stile.fondo}>{children}</div>

/** Finestra sopra la pagina: è aperta finché esiste. */
export function Finestra({ titolo, chiudi, modulo = false, coperta = false, ferma = false, children }: Props) {
  useChiudiConIndietro(chiudi)
  const piena = !usePc() && modulo
  return (
    <Modal
      opened
      onClose={chiudi}
      centered
      closeOnClickOutside={!modulo && !ferma}
      closeOnEscape={!coperta}
      fullScreen={piena}
      title={titolo}
      classNames={{ content: stile.contenuto }}
      styles={{
        title: { fontWeight: 750, fontSize: 20 },
        // misura fissa: ciò che compare mentre si compila scorre dentro, senza spostare la finestra
        ...(modulo && !piena && { content: { height: 'min(760px, 90dvh)' } }),
        // la parte alta è coperta da ora e batteria: lo spazio sta nell'intestazione, che resta ferma in cima.
        // Come margine del contenuto si sommerebbe alla sua posizione, coprendo il primo campo
        ...(piena && {
          header: { paddingTop: 'calc(var(--sopra) + var(--mb-padding, var(--mantine-spacing-md)))' },
          content: { '--sotto': 'env(safe-area-inset-bottom)' },
        }),
      }}
    >
      {children}
    </Modal>
  )
}
