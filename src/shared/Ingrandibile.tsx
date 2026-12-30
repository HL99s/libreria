import { useState, type ReactNode } from 'react'
import { Modal } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { useCopertina } from '../services/copertine'
import { useChiudiConIndietro } from './indietro'
import stile from './Ingrandibile.module.css'

interface Props {
  titolo: string
  /** Nome del file; se la foto non c'è, o non è ancora arrivata, non c'è nulla da ingrandire. */
  file?: string
  /** La foto nella pagina. */
  children: ReactNode
}

/** Una foto che, toccata, si apre a tutto schermo. */
export function Ingrandibile({ titolo, file, children }: Props) {
  const src = useCopertina(file)
  const [aperta, setAperta] = useState(false)
  if (!src) return children
  return (
    <>
      <button
        type="button"
        className={stile.apri}
        aria-label={`Ingrandisci la foto di ${titolo}`}
        onClick={() => setAperta(true)}
      >
        {children}
      </button>
      {aperta && <Ingrandita titolo={titolo} src={src} chiudi={() => setAperta(false)} />}
    </>
  )
}

function Ingrandita({ titolo, src, chiudi }: { titolo: string; src: string; chiudi: () => void }) {
  useChiudiConIndietro(chiudi)
  return (
    <Modal.Root opened onClose={chiudi} fullScreen lockScroll={false}>
      <Modal.Content className={stile.contenuto} aria-label={`Foto di ${titolo}`}>
        <button type="button" className={stile.chiudi} aria-label="Chiudi" onClick={chiudi}>
          <img src={src} alt="" />
          <span className={stile.x}>
            <IconX size={24} aria-hidden="true" />
          </span>
        </button>
      </Modal.Content>
    </Modal.Root>
  )
}
