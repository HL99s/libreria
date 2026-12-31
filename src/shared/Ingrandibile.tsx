import { useRef, useState, type ReactNode } from 'react'
import { Modal } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { useCopertina } from '../services/copertine'
import { useChiudiConIndietro } from './indietro'
import { useTornaFuoco } from './tornaFuoco'
import { useDueDita } from './useDueDita'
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
  useTornaFuoco()
  const x = useRef<HTMLSpanElement>(null)
  const { foto, chiude, eventi } = useDueDita()
  return (
    <Modal.Root opened onClose={chiudi} fullScreen lockScroll={false}>
      <Modal.Content className={stile.contenuto} aria-label={`Foto di ${titolo}`}>
        <button
          type="button"
          className={stile.chiudi}
          aria-label="Chiudi"
          {...eventi}
          onClick={(e) => {
            // sulla X e da tastiera (`detail` è zero) si chiude sempre; altrove solo se non è ingrandita
            if (!e.detail || x.current!.contains(e.target as Node) || chiude()) chiudi()
          }}
        >
          <img ref={foto} src={src} alt="" draggable={false} />
          <span ref={x} className={stile.x}>
            <IconX size={24} aria-hidden="true" />
          </span>
        </button>
      </Modal.Content>
    </Modal.Root>
  )
}
