import { NativeSelect } from '@mantine/core'
import { Link } from 'react-router'
import { useOggetti } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { COLLEZIONI } from '../../domain/collezioni'
import { filtraOggetti, gruppi, ORDINI_OGGETTI, PAROLE, posseduto, type OrdineOggetti } from '../../domain/oggetti'
import { quanti } from '../../domain/testi'
import type { TipoOggetto } from '../../domain/tipi'
import { ModuloOggetto } from '../oggetti/ModuloOggetto'
import barra from './BarraFiltri.module.css'
import { CampoRicerca } from './CampoRicerca'
import { Conteggio } from './Conteggio'
import { Nessuna } from './Nessuna'
import stile from './PaginaCollezione.module.css'
import { opzioni, useOrdineOggetti, useRicercaOggetti } from './useRicerca'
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
  const [ordine, setOrdine] = useOrdineOggetti()
  const voci = filtraOggetti(tutti, cerca, gruppo, ordine)
  const pezzi = voci.reduce((a, [, o]) => a + (o.pezzi || 0), 0)
  const elencoGruppi = gruppi(tutti)

  return (
    <>
      {tutti.length > 0 && (
        <>
          <div className={`${barra.barra} ${barra.oggetti}`}>
            <CampoRicerca
              suggerimento={`Nome, numero o ${parole.gruppo.toLowerCase()}`}
              valore={cerca}
              cambia={(v) => imposta('cerca', v)}
            />
            <NativeSelect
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
            <NativeSelect
              classNames={{ input: barra.campo }}
              aria-label="Ordina"
              data={opzioni(ORDINI_OGGETTI)}
              value={ordine}
              onChange={(e) => setOrdine(e.currentTarget.value as OrdineOggetti)}
            />
          </div>
          <Conteggio
            testo={
              quanti(voci.length, parole.uno, parole.tanti) + (pezzi > 0 ? ` · ${quanti(pezzi, 'pezzo', 'pezzi')}` : '')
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
      {nuova && <ModuloOggetto id={null} tipo={tipo} chiudi={chiudiNuova} />}
    </>
  )
}
