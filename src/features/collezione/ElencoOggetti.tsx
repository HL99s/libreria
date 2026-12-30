import { useState } from 'react'
import { Button, NativeSelect, Popover, Stack, Text, TextInput } from '@mantine/core'
import { IconAdjustmentsHorizontal, IconSearch } from '@tabler/icons-react'
import { Link } from 'react-router'
import { useOggetti } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { filtraOggetti, gruppi, ORDINI_OGGETTI, PAROLE, posseduto, type OrdineOggetti } from '../../domain/oggetti'
import type { TipoOggetto } from '../../domain/tipi'
import { ordineOggettiSalvato } from '../../services/dispositivo'
import { ModuloOggetto } from '../oggetti/ModuloOggetto'
import stile from './PaginaCollezione.module.css'
import { leggiOrdineOggetti, useRicercaOggetti } from './useRicerca'

interface Props {
  tipo: TipoOggetto
  nuova: boolean
  chiudiNuova: () => void
}

/** I Funko Pop o i set LEGO posseduti. Quelli da comprare sono nella loro pagina. */
export function ElencoOggetti({ tipo, nuova, chiudiNuova }: Props) {
  const parole = PAROLE[tipo]
  const tutti = useOggetti(tipo).filter(([, o]) => posseduto(o))
  const { cerca, gruppo, imposta, azzera } = useRicercaOggetti()
  const [ordine, setOrdine] = useState(leggiOrdineOggetti)
  const voci = filtraOggetti(tutti, cerca, gruppo, ordine)
  const pezzi = voci.reduce((a, [, o]) => a + (o.pezzi || 0), 0)
  const elencoGruppi = gruppi(tutti)

  return (
    <>
      {tutti.length > 0 && (
        <>
          <div className={stile.filtri}>
            <TextInput
              type="search"
              autoComplete="off"
              aria-label="Cerca"
              placeholder={`Nome, numero o ${parole.gruppo.toLowerCase()}`}
              leftSection={<IconSearch size={18} aria-hidden="true" />}
              value={cerca}
              onChange={(e) => imposta('cerca', e.currentTarget.value)}
            />
            <Popover position="bottom-end" shadow="md" trapFocus>
              <Popover.Target>
                <Button variant="default" leftSection={<IconAdjustmentsHorizontal size={18} aria-hidden="true" />}>
                  {gruppo ? 'Filtri (1)' : 'Filtri'}
                </Button>
              </Popover.Target>
              <Popover.Dropdown>
                <Stack>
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
                  <NativeSelect
                    label={parole.gruppo}
                    data={[
                      { value: '', label: 'Tutto' },
                      // anche se nel frattempo non c'è più, altrimenti il filtro resterebbe acceso senza vedersi
                      ...new Set([...elencoGruppi, ...(gruppo ? [gruppo] : [])]),
                    ]}
                    value={gruppo}
                    onChange={(e) => imposta('gruppo', e.currentTarget.value || null)}
                  />
                </Stack>
              </Popover.Dropdown>
            </Popover>
          </div>
          <Text id="quante" role="status" size="sm" c="var(--tenue)" my="md">
            {voci.length} {voci.length === 1 ? parole.uno : parole.tanti}
            {pezzi > 0 && ` · ${pezzi.toLocaleString('it-IT')} ${pezzi === 1 ? 'pezzo' : 'pezzi'}`}
          </Text>
        </>
      )}
      {voci.length > 0 ? (
        <ul className={stile.griglia} aria-label="Oggetti">
          {voci.map(([id, o]) => (
            <li key={id}>
              <Link to={'/oggetto/' + id} className={stile.serie}>
                <Copertina titolo={o.nome} file={o.cop} quadrata />
                <span className={stile.titolo}>{o.nome}</span>
                {/* non sopra la foto, come per i manga: coprirebbe il personaggio */}
                <span className={stile.nota}>
                  {[o.numero && 'n. ' + o.numero, o.gruppo, o.edizione].filter(Boolean).join(' · ')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : tutti.length ? (
        <div className={stile.vuoto}>
          <p>Nessun risultato.</p>
          <Button variant="default" onClick={azzera}>
            Togli ricerca e filtri
          </Button>
        </div>
      ) : (
        <div className={stile.vuoto}>
          <p>Questa collezione è vuota. Aggiungi il primo {parole.uno}.</p>
        </div>
      )}
      {nuova && <ModuloOggetto id={null} tipo={tipo} chiudi={chiudiNuova} />}
    </>
  )
}
