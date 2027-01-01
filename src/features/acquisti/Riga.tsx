import { useRef, type ReactNode } from 'react'
import { Button, Title, type ButtonProps } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { Link } from 'react-router'
import { Copertina } from '../../shared/Copertina'
import { COLLEZIONI, type Collezione } from '../../domain/collezioni'
import stile from './PaginaAcquisti.module.css'

/** Ciò che è da comprare di una collezione. */
export const Elenco = ({ collezione, children }: { collezione: Collezione; children: ReactNode }) => (
  <section className={stile.sezione}>
    <Title order={2} size="h4" mb="xs">
      {COLLEZIONI[collezione].nome}
    </Title>
    <ul className={stile.elenco} aria-label={`${COLLEZIONI[collezione].nome} da comprare`}>
      {children}
    </ul>
  </section>
)

interface PropsRiga {
  /** La pagina della scheda. */
  a: string
  titolo: string
  file?: string
  quadrata?: boolean
  nota?: string
  children: ReactNode
}

/** Una serie, un Funko o un LEGO, con i suoi pulsanti. */
export const Riga = ({ a, titolo, file, quadrata, nota, children }: PropsRiga) => (
  <li className={stile.riga}>
    {/* ripete il titolo: si salta con la tastiera e nella lettura dello schermo */}
    <Link to={a} className={stile.copertina} tabIndex={-1} aria-hidden="true">
      <Copertina titolo={titolo} file={file} quadrata={quadrata} />
    </Link>
    <div>
      <Link to={a} className={stile.titolo}>
        {titolo}
      </Link>
      {nota && <p className={stile.nota}>{nota}</p>}
      {children}
    </div>
  </li>
)

interface PropsPulsante extends ButtonProps {
  preso: boolean
  /** Cosa si compra, per chi non vede la riga. */
  cosa: string
  tocca: () => void
}

/** Segna qualcosa come comprato; toccandolo ancora si annulla. */
export function PulsanteComprato({ preso, cosa, tocca, children, ...altro }: PropsPulsante) {
  const ultimo = useRef(-Infinity)
  return (
    <Button
      variant={preso ? 'filled' : 'default'}
      px="sm"
      aria-label={`${preso ? 'Comprato, tocca per annullare' : 'Segna come comprato'}: ${cosa}`}
      onClick={(e) => {
        // un doppio tocco vale uno, altrimenti il secondo annullerebbe il primo
        const doppio = e.timeStamp - ultimo.current < 500
        ultimo.current = e.timeStamp
        if (!doppio) tocca()
      }}
      {...altro}
    >
      {children}
      {preso && <IconCheck size={11} stroke={3} className={stile.spunta} aria-hidden="true" />}
    </Button>
  )
}
