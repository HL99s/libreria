import { useState } from 'react'
import { Button, Text, Title } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { Link, useNavigate } from 'react-router'
import { useVoci } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { Fascetta } from '../../comuni/Fascetta'
import { filtra, ordina, STATI, parole, trovataPer } from '../../dominio/ricerca'
import { copie } from '../../dominio/serie'
import { senzaTipo, tipoDi } from '../../dominio/tipo'
import type { Serie } from '../../dominio/tipi'
import { ordineSalvato } from '../../servizi/dispositivo'
import { ModuloSerie } from '../serie/ModuloSerie'
import { BarraFiltri } from './BarraFiltri'
import stile from './PaginaCollezione.module.css'
import { leggiOrdine, useRicerca } from './ricerca'

export function PaginaCollezione() {
  const tutte = useVoci()
  const { filtri, imposta, azzera } = useRicerca()
  const [ordine, setOrdine] = useState(leggiOrdine)
  const [nuova, setNuova] = useState(false)
  const vai = useNavigate()
  const voci = ordina(filtra(tutte, filtri), ordine)
  const volumi = voci.reduce((a, [, s]) => a + copie(s), 0)
  const p = parole(filtri.cerca)
  const nota = (s: Serie) => {
    const per = trovataPer(s, p)
    return [tipoDi(s) === 'novel' && 'Novel', per && 'Trovata per: ' + per].filter(Boolean).join(' · ')
  }

  return (
    <>
      <header className={stile.testata}>
        <Title order={1}>Collezione</Title>
        <Button leftSection={<IconPlus size={18} aria-hidden="true" />} onClick={() => setNuova(true)}>
          Aggiungi serie
        </Button>
      </header>
      {tutte.length > 0 && (
        <>
          <BarraFiltri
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
          {voci.map(([id, s]) => (
            <li key={id}>
              <Link to={'/serie/' + id} className={stile.serie}>
                <Copertina titolo={s.titolo} file={s.cop}>
                  <Fascetta serie={s} />
                </Copertina>
                <span className={stile.titolo}>{senzaTipo(s.titolo)}</span>
                {nota(s) && <span className={stile.nota}>{nota(s)}</span>}
              </Link>
            </li>
          ))}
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
        <p className={stile.vuoto}>La collezione è vuota. Aggiungi la prima serie.</p>
      )}
      {nuova && (
        <ModuloSerie
          id={null}
          titoloProposto={voci.length ? '' : filtri.cerca.trim()}
          chiudi={() => setNuova(false)}
          suCreata={(id) => vai('/serie/' + id)}
        />
      )}
    </>
  )
}
