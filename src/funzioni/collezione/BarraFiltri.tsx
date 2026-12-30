import { Button, Checkbox, NativeSelect, Popover, SegmentedControl, Stack, TextInput } from '@mantine/core'
import { IconAdjustmentsHorizontal, IconSearch } from '@tabler/icons-react'
import { GENERI, TARGET } from '../../dominio/generi'
import { ALTRI_FILTRI, ORDINI, STATI, type Filtri, type Ordine } from '../../dominio/ricerca'
import type { Voce } from '../../dominio/tipi'
import stile from './BarraFiltri.module.css'

const opzioni = (voci: Record<string, { nome: string }>) =>
  Object.entries(voci).map(([value, { nome }]) => ({ value, label: nome }))

interface Props {
  /** Tutte quelle della collezione, anche fuori dai filtri. */
  serie: Voce[]
  filtri: Filtri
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
      <TextInput
        type="search"
        autoComplete="off"
        aria-label="Cerca"
        placeholder="Titolo, editore o genere"
        leftSection={<IconSearch size={18} aria-hidden="true" />}
        value={f.cerca}
        onChange={(e) => imposta('cerca', e.currentTarget.value)}
      />
      <SegmentedControl
        className={stile.stato}
        aria-label="Situazione"
        data={opzioni(STATI)}
        value={f.stato}
        onChange={(v) => imposta('stato', v === 'tutte' ? null : v)}
      />
      <Popover position="bottom-end" shadow="md" trapFocus>
        <Popover.Target>
          <Button variant="default" leftSection={<IconAdjustmentsHorizontal size={18} aria-hidden="true" />}>
            {accesi ? `Filtri (${accesi})` : 'Filtri'}
          </Button>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack>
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
          </Stack>
        </Popover.Dropdown>
      </Popover>
    </div>
  )
}
