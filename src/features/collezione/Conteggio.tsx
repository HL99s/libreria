import { Button, Text } from '@mantine/core'
import stile from './PaginaCollezione.module.css'

interface Props {
  testo: string
  /** I filtri attivi, a parole. */
  filtri: string[]
  /** Assente se è quello di partenza. */
  ordine?: string
  togli: () => void
}

/** Sotto la ricerca: quante voci si vedono e perché. */
export function Conteggio({ testo, filtri, ordine, togli }: Props) {
  const perche = [...filtri, ordine].filter(Boolean).join(' · ')
  return (
    <div className={stile.conteggio}>
      <div>
        <Text id="quante" role="status" size="sm" c="var(--tenue)">
          {testo}
        </Text>
        {perche && (
          <Text id="perche" size="sm" fw={550}>
            {perche}
          </Text>
        )}
      </div>
      {filtri.length > 0 && (
        <Button variant="subtle" size="sm" px="xs" mih={44} my={-10} mr={-10} c="var(--verde-testo)" onClick={togli}>
          Togli filtri
        </Button>
      )}
    </div>
  )
}
