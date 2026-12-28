import { Button, Checkbox, NativeSelect, Popover, SegmentedControl, Stack, TextInput } from '@mantine/core'
import { IconAdjustmentsHorizontal, IconSearch } from '@tabler/icons-react'
import { ALTRI_FILTRI, ORDINI, STATI, type Filtri, type Ordine } from '../../dominio/ricerca'
import stile from './BarraFiltri.module.css'

const opzioni = (voci: Record<string, { nome: string }>) =>
  Object.entries(voci).map(([value, { nome }]) => ({ value, label: nome }))

interface Props {
  filtri: Filtri
  imposta: (nome: string, valore: string | null) => void
  ordine: Ordine
  setOrdine: (o: Ordine) => void
}

export function BarraFiltri({ filtri: f, imposta, ordine, setOrdine }: Props) {
  const accesi = f.altri.length
  return (
    <div className={stile.barra}>
      <TextInput
        type="search"
        autoComplete="off"
        aria-label="Cerca"
        placeholder="Titolo, editore o edizione"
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
