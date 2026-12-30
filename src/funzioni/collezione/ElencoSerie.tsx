import { useState } from 'react'
import { Button, Text } from '@mantine/core'
import { Link, useNavigate } from 'react-router'
import { useVoci } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { Fascetta } from '../../comuni/Fascetta'
import { filtra, ordina, STATI, parole, trovataPer } from '../../dominio/ricerca'
import { copie } from '../../dominio/serie'
import { senzaTipo, tipoDi, type Tipo } from '../../dominio/tipo'
import { ordineSalvato } from '../../servizi/dispositivo'
import { ModuloSerie } from '../serie/ModuloSerie'
import { BarraFiltri } from './BarraFiltri'
import stile from './PaginaCollezione.module.css'
import { leggiOrdine, useRicerca } from './ricerca'

interface Props {
  tipo: Tipo
  /** La finestra "Aggiungi serie". */
  nuova: boolean
  chiudiNuova: () => void
}

/** Le serie di una collezione, manga o light novel. */
export function ElencoSerie({ tipo, nuova, chiudiNuova }: Props) {
  const tutte = useVoci().filter(([, s]) => tipoDi(s) === tipo)
  const { filtri, imposta, azzera } = useRicerca()
  const [ordine, setOrdine] = useState(leggiOrdine)
  const vai = useNavigate()
  const voci = ordina(filtra(tutte, filtri), ordine)
  const volumi = voci.reduce((a, [, s]) => a + copie(s), 0)
  const p = parole(filtri.cerca)

  return (
    <>
      {tutte.length > 0 && (
        <>
          <BarraFiltri
            serie={tutte}
            filtri={filtri}
            imposta={imposta}
            ordine={ordine}
            setOrdine={(o) => {
              setOrdine(o)
              ordineSalvato.set(o)
            }}
          />
          <Text id="quante" role="status" size="sm" c="var(--tenue)" my="md">
            {voci.length} serie
            {volumi > 0 && ` · ${volumi.toLocaleString('it-IT')} ${volumi === 1 ? 'volume' : 'volumi'}`}
          </Text>
        </>
      )}
      {voci.length > 0 ? (
        <ul className={stile.griglia} aria-label="Serie">
          {voci.map(([id, s]) => {
            const per = trovataPer(s, p)
            return (
              <li key={id}>
                <Link to={'/serie/' + id} className={stile.serie}>
                  <Copertina titolo={s.titolo} file={s.cop}>
                    <Fascetta serie={s} />
                  </Copertina>
                  <span className={stile.titolo}>{senzaTipo(s.titolo)}</span>
                  {per && <span className={stile.nota}>Trovata per: {per}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      ) : tutte.length ? (
        <div className={stile.vuoto}>
          <p>
            {filtri.stato === 'seguite' && !tutte.some(([, s]) => STATI.seguite.vale(s))
              ? 'Non stai completando nessuna serie. Aprine una e attiva "Sto completando questa serie".'
              : 'Nessuna serie trovata.'}
          </p>
          <Button variant="default" onClick={azzera}>
            Togli ricerca e filtri
          </Button>
        </div>
      ) : (
        <p className={stile.vuoto}>Questa collezione è vuota. Aggiungi la prima serie.</p>
      )}
      {nuova && (
        <ModuloSerie
          id={null}
          titoloProposto={voci.length ? '' : filtri.cerca.trim()}
          tipoProposto={tipo}
          chiudi={chiudiNuova}
          suCreata={(id) => vai('/serie/' + id)}
        />
      )}
    </>
  )
}
