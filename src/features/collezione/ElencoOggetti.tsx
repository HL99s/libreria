import { useState } from 'react'
import { NativeSelect } from '@mantine/core'
import { Link, useNavigate } from 'react-router'
import { useOggetti } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { COLLEZIONI } from '../../domain/collezioni'
import { filtraOggetti, gruppi, ORDINI_OGGETTI, PAROLE, posseduto, type OrdineOggetti } from '../../domain/oggetti'
import type { TipoOggetto } from '../../domain/tipi'
import { ordineOggettiSalvato } from '../../services/dispositivo'
import { ModuloOggetto } from '../oggetti/ModuloOggetto'
import barra from './BarraFiltri.module.css'
import { CampoRicerca } from './CampoRicerca'
import { Conteggio } from './Conteggio'
import { Filtri } from './Filtri'
import { Nessuna } from './Nessuna'
import stile from './PaginaCollezione.module.css'
import { leggiOrdineOggetti, useRicercaOggetti } from './useRicerca'
import { Vuota } from './Vuota'

interface Props {
  tipo: TipoOggetto
  nuova: boolean
  chiudiNuova: () => void
}

/** I Funko Pop o i set LEGO posseduti. Quelli da comprare sono nella loro pagina. */
export function ElencoOggetti({ tipo, nuova, chiudiNuova }: Props) {
  const parole = PAROLE[tipo]
  const tutti = useOggetti(tipo).filter(([, o]) => posseduto(o))
  const { cerca, gruppo, imposta, togli, azzera } = useRicercaOggetti()
  const vai = useNavigate()
  const [ordine, setOrdine] = useState(leggiOrdineOggetti)
  const voci = filtraOggetti(tutti, cerca, gruppo, ordine)
  const pezzi = voci.reduce((a, [, o]) => a + (o.pezzi || 0), 0)
  const elencoGruppi = gruppi(tutti)

  return (
    <>
      {tutti.length > 0 && (
        <>
          <div className={barra.barra}>
            <CampoRicerca
              suggerimento={`Nome, numero o ${parole.gruppo.toLowerCase()}`}
              valore={cerca}
              cambia={(v) => imposta('cerca', v)}
            />
            <NativeSelect
              className={barra.gruppo}
              classNames={{ input: barra.campo }}
              aria-label={parole.gruppo}
              data={[
                { value: '', label: `${parole.gruppo}: ${parole.tutti.toLowerCase()}` },
                // anche se nel frattempo non c'è più, altrimenti il filtro resterebbe acceso senza vedersi
                ...new Set([...elencoGruppi, ...(gruppo ? [gruppo] : [])]),
              ]}
              value={gruppo}
              onChange={(e) => imposta('gruppo', e.currentTarget.value || null)}
            />
            <Filtri nome="Ordina">
              <NativeSelect
                label="Ordina"
                data={Object.entries(ORDINI_OGGETTI).map(([value, { nome }]) => ({ value, label: nome }))}
                value={ordine}
                onChange={(e) => {
                  const o = e.currentTarget.value as OrdineOggetti
                  setOrdine(o)
                  ordineOggettiSalvato.set(o)
                }}
              />
            </Filtri>
          </div>
          <Conteggio
            testo={
              `${voci.length} ${voci.length === 1 ? parole.uno : parole.tanti}` +
              (pezzi > 0 ? ` · ${pezzi.toLocaleString('it-IT')} ${pezzi === 1 ? 'pezzo' : 'pezzi'}` : '')
            }
            filtri={gruppo ? [gruppo] : []}
            ordine={ORDINI_OGGETTI[ordine].nome}
            ordineSolito={ordine === 'nome'}
            togli={() => togli('gruppo')}
          />
        </>
      )}
      {voci.length > 0 ? (
        <ul className={`${stile.griglia} ${stile.elenco}`} aria-label={COLLEZIONI[tipo].nome}>
          {voci.map(([id, o]) => (
            <li key={id}>
              <Link to={'/oggetto/' + id} className={stile.serie}>
                <Copertina titolo={o.nome} file={o.cop} quadrata />
                <span className={stile.titolo}>{o.nome}</span>
                {/* non sopra la foto, come per i manga: coprirebbe il personaggio */}
                <span className={stile.nota}>
                  {o.numero && 'N. ' + o.numero}
                  {o.numero && o.gruppo && ' · '}
                  {o.gruppo && <span className={stile.intera}>{o.gruppo}</span>}
                </span>
                {o.edizione && <span className={`${stile.nota} ${stile.edizione}`}>{o.edizione}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : tutti.length ? (
        <Nessuna
          quale={tipo}
          cerca={cerca}
          filtrata={!!gruppo}
          testo="Nessun risultato."
          togliFiltri={() => togli('gruppo')}
          azzera={azzera}
        />
      ) : (
        <Vuota prima={`il primo ${parole.uno}`} />
      )}
      {nuova && <ModuloOggetto id={null} tipo={tipo} chiudi={chiudiNuova} suCreato={(id) => vai('/oggetto/' + id)} />}
    </>
  )
}
