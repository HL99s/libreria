import { useState } from 'react'
import { Button, Text, Title } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { elenco } from '../../dominio/serie'
import { Copertina } from '../comuni/Copertina'
import { Fascetta } from '../comuni/Fascetta'
import { senzaTipo, tipoDi } from '../comuni/tipo'
import { useDati } from '../dati'
import { ModuloSerie } from '../serie/ModuloSerie'
import { BarraFiltri } from './BarraFiltri'
import { filtra, leggiFiltri } from './filtri'
import stile from './PaginaCollezione.module.css'

export function PaginaCollezione() {
  const tutte = elenco(useDati())
  const [query, setQuery] = useSearchParams()
  const [nuova, setNuova] = useState(false)
  const vai = useNavigate()
  const filtri = leggiFiltri(query)
  const voci = filtra(tutte, filtri)

  /** `null` toglie il filtro. Non aggiunge passi alla cronologia: "Indietro" non deve ripercorrere i filtri. */
  const imposta = (nome: string, valore: string | null) =>
    setQuery(
      (q) => {
        if (valore) q.set(nome, valore)
        else q.delete(nome)
        return q
      },
      { replace: true, preventScrollReset: true },
    )

  return (
    <>
      <header className={stile.testata}>
        <Title order={1}>Collezione</Title>
        <Button leftSection={<IconPlus size={18} aria-hidden="true" />} onClick={() => setNuova(true)}>
          Aggiungi serie
        </Button>
      </header>
      <BarraFiltri filtri={filtri} imposta={imposta} />
      <Text role="status" size="sm" c="var(--tenue)" my="md">
        {voci.length} serie
      </Text>
      {voci.length ? (
        <ul className={stile.griglia}>
          {voci.map(([id, s]) => (
            <li key={id}>
              <Link to={'/serie/' + id} className={stile.serie}>
                <Copertina titolo={s.titolo}>
                  <Fascetta serie={s} />
                </Copertina>
                <span className={stile.titolo}>{senzaTipo(s.titolo)}</span>
                {tipoDi(s) === 'novel' && <span className={stile.tipo}>Novel</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={stile.vuoto}>
          <p>Nessuna serie trovata.</p>
          <Button variant="default" onClick={() => setQuery({}, { replace: true })}>
            Togli ricerca e filtri
          </Button>
        </div>
      )}
      {nuova && (
        <ModuloSerie
          id={null}
          titoloProposto={filtri.cerca}
          chiudi={() => setNuova(false)}
          suCreata={(id) => vai('/serie/' + id)}
        />
      )}
    </>
  )
}
