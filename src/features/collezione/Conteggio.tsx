import { Button, Text } from '@mantine/core'
import stile from './PaginaCollezione.module.css'

interface Props {
  testo: string
  /** Genere, target, serie o tema scelti: si mostrano come sono scritti. */
  filtri: string[]
  /** Gli altri filtri attivi, a parole. */
  altri?: string[]
  ordine: string
  /** Quello di partenza: si dice solo se non ci sono filtri. */
  ordineSolito: boolean
  togli: () => void
}

const minuscola = (t: string) => t[0].toLowerCase() + t.slice(1)

/**
 * Sotto la ricerca: quante voci si vedono e perché.
 * È sempre alto uguale, qualunque cosa sia scelta: altrimenti l'elenco sotto si sposterebbe.
 */
export function Conteggio({ testo, filtri, altri = [], ordine, ordineSolito, togli }: Props) {
  const filtrato = filtri.length + altri.length > 0
  const frasi = filtrato && ordineSolito ? altri : [...altri, ordine]
  // la maiuscola serve solo all'inizio della riga
  const perche = [...filtri, ...frasi.map((t, i) => (filtri.length + i ? minuscola(t) : t))].join(' · ')
  return (
    <div className={stile.conteggio}>
      <Text id="quante" className={stile.quante} role="status" size="sm" c="var(--tenue)">
        {testo}
      </Text>
      {filtrato && (
        // i margini tolgono l'altezza in più del pulsante, che alzerebbe la riga
        <Button
          className={stile.togli}
          variant="subtle"
          size="sm"
          px="xs"
          mih={44}
          my={-12}
          mr={-10}
          c="var(--verde-testo)"
          onClick={togli}
        >
          Togli filtri
        </Button>
      )}
      <Text
        id="perche"
        className={stile.perche}
        size="sm"
        fw={filtrato || !ordineSolito ? 550 : undefined}
        c={filtrato || !ordineSolito ? undefined : 'var(--tenue)'}
        title={perche}
      >
        {perche}
      </Text>
    </div>
  )
}
