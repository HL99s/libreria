import { Button, Text } from '@mantine/core'
import stile from './PaginaCollezione.module.css'

interface Props {
  testo: string
  /** Genere, target, serie o tema scelti: si mostrano come sono scritti. */
  filtri: string[]
  /** Gli altri filtri attivi, a parole. */
  altri?: string[]
  /** Assente se è quello di partenza. */
  ordine?: string
  togli: () => void
}

const minuscola = (t: string) => t[0].toLowerCase() + t.slice(1)

/** Sotto la ricerca: quante voci si vedono e perché. */
export function Conteggio({ testo, filtri, altri = [], ordine, togli }: Props) {
  const frasi = ordine ? [...altri, ordine] : altri
  // la maiuscola serve solo all'inizio della riga
  const perche = [...filtri, ...frasi.map((t, i) => (filtri.length + i ? minuscola(t) : t))].join(' · ')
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
      {filtri.length + altri.length > 0 && (
        <Button variant="subtle" size="sm" px="xs" mih={44} my={-10} mr={-10} c="var(--verde-testo)" onClick={togli}>
          Togli filtri
        </Button>
      )}
    </div>
  )
}
