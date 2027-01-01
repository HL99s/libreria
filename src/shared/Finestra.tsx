import { useLayoutEffect, type ReactNode } from 'react'
import { Modal } from '@mantine/core'
import { finestraCambiata } from './doppioTocco'
import { useChiudiConIndietro } from './indietro'
import stile from './Finestra.module.css'
import { usePc } from './schermo'
import { useTornaFuoco } from './tornaFuoco'

interface Props {
  titolo: string
  chiudi: () => void
  /** Contiene campi da compilare: sul telefono occupa tutto lo schermo e un clic fuori non la chiude. */
  modulo?: boolean
  /** Sul PC è larga il doppio, per un modulo su due colonne. */
  larga?: boolean
  /** Ha un'altra finestra sopra: Esc deve chiudere solo quella. */
  coperta?: boolean
  /** Non si chiude in nessun modo: né con la X, né con Esc, né con un tocco fuori o "Indietro". */
  obbligatoria?: boolean
  children: ReactNode
}

/** I pulsanti in fondo a una finestra: sempre visibili, anche quando il resto scorre. */
export const Fondo = ({ children }: { children: ReactNode }) => <div className={stile.fondo}>{children}</div>

/** `classNames` di un campo il cui errore non deve spostare quelli sotto. */
export const SENZA_SPOSTARE = { error: stile.errore }

/** Finestra sopra la pagina: è aperta finché esiste. */
export function Finestra({ titolo, chiudi, modulo, larga, coperta, obbligatoria, children }: Props) {
  useChiudiConIndietro(chiudi)
  useTornaFuoco()
  useLayoutEffect(() => {
    finestraCambiata()
    return finestraCambiata
  }, [])
  const piena = !usePc() && !!modulo
  return (
    <Modal
      opened
      onClose={chiudi}
      centered
      size={larga ? 860 : undefined}
      closeOnClickOutside={!modulo && !obbligatoria}
      closeOnEscape={!coperta && !obbligatoria}
      withCloseButton={!obbligatoria}
      fullScreen={piena}
      title={titolo}
      classNames={{ content: modulo ? `${stile.contenuto} ${stile.modulo}` : stile.contenuto }}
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
