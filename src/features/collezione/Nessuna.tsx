import { Button, Group } from '@mantine/core'
import { Link } from 'react-router'
import { COLLEZIONI, diSerie, NOMI_COLLEZIONI, type Collezione } from '../../domain/collezioni'
import { filtraOggetti, posseduto } from '../../domain/oggetti'
import { trovata } from '../../domain/ricerca'
import { parole } from '../../domain/testi'
import { tipoDi } from '../../domain/tipoSerie'
import { useOggetti, useVoci } from '../../shared/collezione'
import stile from './PaginaCollezione.module.css'

interface Props {
  quale: Collezione
  cerca: string
  /** Filtri accesi, oltre alla ricerca. */
  filtrata: boolean
  /** Cosa dire se non si trova da nessuna parte. */
  testo: string
  /** Un motivo più preciso, da dire comunque. */
  motivo?: string
  togliFiltri: () => void
  azzera: () => void
}

/** Al posto dell'elenco quando la ricerca non trova nulla: dice se ciò che si cerca è altrove. */
export function Nessuna({ quale, cerca, filtrata, testo, motivo, togliFiltri, azzera }: Props) {
  const serie = useVoci()
  const oggetti = useOggetti()
  const p = parole(cerca)
  const trovate = (c: Collezione) =>
    diSerie(c)
      ? serie.filter(([, s]) => tipoDi(s) === c && trovata(s, p)).length
      : trovati.filter(([, o]) => o.tipo === c && posseduto(o)).length
  const trovati = p.length ? filtraOggetti(oggetti, cerca, '', 'nome') : []
  const qui = filtrata && p.length ? trovate(quale) : 0
  const altrove = p.length ? NOMI_COLLEZIONI.filter((c) => c !== quale).map((c) => ({ c, n: trovate(c) })) : []
  const daComprare = trovati.filter(([, o]) => !posseduto(o)).length
  const posti = altrove.filter((x) => x.n)
  const altriPosti = qui + posti.length + daComprare > 0
  return (
    <div className={`${stile.vuoto} ${stile.elenco}`}>
      <p>{motivo || (altriPosti ? 'Qui non risulta, ma si trova così:' : testo)}</p>
      {altriPosti && (
        <Group justify="center" gap="xs">
          {qui > 0 && (
            <Button variant="default" onClick={togliFiltri}>
              Senza filtri: {qui}
            </Button>
          )}
          {posti.map(({ c, n }) => (
            <Button
              key={c}
              component={Link}
              to={{ pathname: COLLEZIONI[c].a, search: '?' + new URLSearchParams({ cerca }) }}
              variant="default"
            >
              {COLLEZIONI[c].nome}: {n}
            </Button>
          ))}
          {daComprare > 0 && (
            <Button component={Link} to="/comprare" variant="default">
              Da comprare: {daComprare}
            </Button>
          )}
        </Group>
      )}
      {/* su una riga sua: non è un altro posto dove guardare */}
      <Button variant="default" onClick={azzera}>
        Togli ricerca e filtri
      </Button>
    </div>
  )
}
