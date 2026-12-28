import { useState } from 'react'
import { Button, NativeSelect, Popover, Stack, Text, TextInput } from '@mantine/core'
import { IconAdjustmentsHorizontal, IconClipboardList, IconSearch } from '@tabler/icons-react'
import { useOggetti } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { filtraOggetti, gruppi, ORDINI_OGGETTI, PAROLE, posseduto, type OrdineOggetti } from '../../dominio/oggetti'
import type { TipoOggetto } from '../../dominio/tipi'
import { ordineOggettiSalvato } from '../../servizi/dispositivo'
import { IncollaElenco } from '../oggetti/IncollaElenco'
import { ModuloOggetto } from '../oggetti/ModuloOggetto'
import stile from './PaginaCollezione.module.css'
import { leggiOrdineOggetti, useRicercaOggetti } from './ricerca'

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
  const [aperto, setAperto] = useState<string | null>(null)
  const [incolla, setIncolla] = useState(false)
  const voci = filtraOggetti(tutti, cerca, gruppo, ordine)
  const pezzi = voci.reduce((a, [, o]) => a + (o.pezzi || 0), 0)
  const elencoGruppi = gruppi(tutti)

  const daIncollare = (
    <Button
      variant="subtle"
      color="gray"
      c="var(--inchiostro)"
      leftSection={<IconClipboardList size={18} aria-hidden="true" />}
      onClick={() => setIncolla(true)}
    >
      Incolla un elenco
    </Button>
  )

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
          <div className={stile.conteggio}>
            <Text id="quante" role="status" size="sm" c="var(--tenue)">
              {voci.length} {voci.length === 1 ? parole.uno : parole.tanti}
              {pezzi > 0 && ` · ${pezzi.toLocaleString('it-IT')} ${pezzi === 1 ? 'pezzo' : 'pezzi'}`}
            </Text>
            {daIncollare}
          </div>
        </>
      )}
      {voci.length > 0 ? (
        <ul className={stile.griglia} aria-label="Oggetti">
          {voci.map(([id, o]) => (
            <li key={id}>
              <button type="button" className={`${stile.serie} ${stile.oggetto}`} onClick={() => setAperto(id)}>
                <Copertina titolo={o.nome} file={o.cop} quadrata />
                <span className={stile.titolo}>{o.nome}</span>
                {/* non sopra la foto, come per i manga: coprirebbe il personaggio */}
                <span className={stile.nota}>
                  {[o.numero && 'n. ' + o.numero, o.gruppo, o.variante].filter(Boolean).join(' · ')}
                </span>
              </button>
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
          <p>Questa collezione è vuota. Aggiungi il primo {parole.uno}, oppure incolla l'elenco che hai già.</p>
          {daIncollare}
        </div>
      )}
      {nuova && <ModuloOggetto id={null} tipo={tipo} chiudi={chiudiNuova} />}
      {aperto && <ModuloOggetto id={aperto} tipo={tipo} chiudi={() => setAperto(null)} />}
      {incolla && <IncollaElenco tipo={tipo} chiudi={() => setIncolla(false)} />}
    </>
  )
}
