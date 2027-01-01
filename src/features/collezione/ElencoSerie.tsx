import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useVoci } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { Fascetta } from './Fascetta'
import { ALTRI_FILTRI, filtra, ordina, ORDINI, STATI, parole, trovataPer } from '../../domain/ricerca'
import { copie } from '../../domain/serie'
import { senzaTipo, tipoDi, type Tipo } from '../../domain/tipoSerie'
import { ordineSalvato } from '../../services/dispositivo'
import { ModuloSerie } from '../serie/ModuloSerie'
import { BarraFiltri } from './BarraFiltri'
import { Conteggio } from './Conteggio'
import { Nessuna } from './Nessuna'
import stile from './PaginaCollezione.module.css'
import { leggiOrdine, useRicerca } from './useRicerca'
import { Vuota } from './Vuota'

interface Props {
  tipo: Tipo
  /** La finestra "Aggiungi serie". */
  nuova: boolean
  chiudiNuova: () => void
}

/** Le serie di una collezione, manga o light novel. */
export function ElencoSerie({ tipo, nuova, chiudiNuova }: Props) {
  const tutte = useVoci().filter(([, s]) => tipoDi(s) === tipo)
  const { filtri, imposta, togli, azzera } = useRicerca()
  const [ordine, setOrdine] = useState(leggiOrdine)
  const vai = useNavigate()
  const voci = ordina(filtra(tutte, filtri), ordine)
  const volumi = voci.reduce((a, [, s]) => a + copie(s), 0)
  const p = parole(filtri.cerca)
  const { cerca, stato, genere, target, altri } = filtri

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
          <Conteggio
            testo={
              `${voci.length} serie` +
              (volumi > 0 ? ` · ${volumi.toLocaleString('it-IT')} ${volumi === 1 ? 'volume' : 'volumi'}` : '')
            }
            filtri={[genere, target].filter(Boolean)}
            altri={altri.map((k) => ALTRI_FILTRI[k].breve)}
            ordine={ORDINI[ordine].nome}
            ordineSolito={ordine === 'titolo'}
            togli={() => togli('genere', 'target', ...filtri.altri)}
          />
        </>
      )}
      {voci.length > 0 ? (
        <ul className={`${stile.griglia} ${stile.elenco}`} aria-label="Serie">
          {voci.map(([id, s]) => {
            const per = trovataPer(s, p)
            return (
              <li key={id}>
                <Link to={'/serie/' + id} className={stile.serie}>
                  <Copertina titolo={s.titolo} file={s.cop}>
                    <Fascetta serie={s} />
                  </Copertina>
                  <span className={stile.titolo}>{senzaTipo(s.titolo)}</span>
                  {per.ho && (
                    <span className={stile.nota}>
                      Trovata per: <span className={stile.intera}>{per.ho}</span>
                    </span>
                  )}
                  {per.voglio && (
                    <span className={`${stile.nota} ${stile.voglio}`}>
                      Da comprare: <span className={stile.intera}>{per.voglio}</span>
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      ) : tutte.length ? (
        <Nessuna
          quale={tipo}
          cerca={cerca}
          filtrata={stato !== 'tutte' || !!genere || !!target || altri.length > 0}
          testo="Nessuna serie trovata."
          motivo={
            stato === 'seguite' && !tutte.some(([, s]) => STATI.seguite.vale(s))
              ? 'Non stai completando nessuna serie. Aprine una e attiva "Sto completando questa serie".'
              : undefined
          }
          togliFiltri={() => togli('stato', 'genere', 'target', ...altri)}
          azzera={azzera}
        />
      ) : (
        <Vuota prima="la prima serie" />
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
