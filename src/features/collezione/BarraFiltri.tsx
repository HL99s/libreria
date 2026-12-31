import { Checkbox, NativeSelect, SegmentedControl } from '@mantine/core'
import { GENERI, TARGET } from '../../domain/generi'
import { ALTRI_FILTRI, ORDINI, STATI, type Filtri as FiltriScelti, type Ordine } from '../../domain/ricerca'
import type { Voce } from '../../domain/tipi'
import { CampoRicerca } from './CampoRicerca'
import { Filtri } from './Filtri'
import stile from './BarraFiltri.module.css'

const opzioni = (voci: Record<string, { nome: string }>) =>
  Object.entries(voci).map(([value, { nome }]) => ({ value, label: nome }))

interface Props {
  /** Tutte quelle della collezione, anche fuori dai filtri. */
  serie: Voce[]
  filtri: FiltriScelti
  imposta: (nome: string, valore: string | null) => void
  ordine: Ordine
  setOrdine: (o: Ordine) => void
}

export function BarraFiltri({ serie, filtri: f, imposta, ordine, setOrdine }: Props) {
  const accesi = f.altri.length + +!!f.genere + +!!f.target
  // solo le voci che trovano qualcosa, più quella scelta: altrimenti il filtro resterebbe acceso senza vedersi
  const usati = new Set(serie.flatMap(([, s]) => [...(s.generi || []), s.target || '']))
  const scelte = [
    { nome: 'genere', titolo: 'Genere', valore: f.genere, elenco: GENERI },
    { nome: 'target', titolo: 'Target', valore: f.target, elenco: TARGET },
  ].map((x) => ({ ...x, elenco: x.elenco.filter((v) => usati.has(v) || v === x.valore) }))
  return (
    <div className={stile.barra}>
      <CampoRicerca suggerimento="Titolo, editore o genere" valore={f.cerca} cambia={(v) => imposta('cerca', v)} />
      <SegmentedControl
        className={stile.stato}
        aria-label="Situazione"
        data={opzioni(STATI)}
        value={f.stato}
        onChange={(v) => imposta('stato', v === 'tutte' ? null : v)}
      />
      <Filtri accesi={accesi}>
        <NativeSelect
          label="Ordina"
          data={opzioni(ORDINI)}
          value={ordine}
          onChange={(e) => setOrdine(e.currentTarget.value as Ordine)}
        />
        {scelte.map(
          ({ nome, titolo, valore, elenco }) =>
            elenco.length > 0 && (
              <NativeSelect
                key={nome}
                label={titolo}
                data={[{ value: '', label: 'Tutti' }, ...elenco]}
                value={valore}
                onChange={(e) => imposta(nome, e.currentTarget.value || null)}
              />
            ),
        )}
        {opzioni(ALTRI_FILTRI).map(({ value, label }) => (
          <Checkbox
            key={value}
            label={label}
            checked={f.altri.some((k) => k === value)}
            onChange={(e) => imposta(value, e.currentTarget.checked ? 'si' : null)}
          />
        ))}
      </Filtri>
    </div>
  )
}
