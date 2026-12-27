import { Button, Checkbox, NativeSelect, Popover, SegmentedControl, Stack, Text, TextInput } from '@mantine/core'
import { IconAdjustmentsHorizontal, IconSearch } from '@tabler/icons-react'
import { ORDINI } from '../../dominio/ricerca'
import stile from './BarraFiltri.module.css'
import { STATI, TIPI, type Filtri } from './filtri'

const opzioni = (voci: Record<string, { nome: string }>) =>
  Object.entries(voci).map(([value, { nome }]) => ({ value, label: nome }))

interface Props {
  filtri: Filtri
  imposta: (nome: string, valore: string | null) => void
}

export function BarraFiltri({ filtri: f, imposta }: Props) {
  const altri = +(f.tipo !== 'tutti') + +f.speciali
  return (
    <div className={stile.barra}>
      <TextInput
        className={stile.cerca}
        type="search"
        size="md"
        aria-label="Cerca"
        placeholder="Titolo, editore o edizione"
        leftSection={<IconSearch size={18} aria-hidden="true" />}
        value={f.cerca}
        onChange={(e) => imposta('cerca', e.currentTarget.value)}
      />
      <SegmentedControl
        className={stile.stato}
        aria-label="Stato"
        data={opzioni(STATI)}
        value={f.stato}
        onChange={(v) => imposta('stato', v === 'tutte' ? null : v)}
      />
      <Popover position="bottom-end" shadow="md" trapFocus>
        <Popover.Target>
          <Button
            className={stile.altri}
            variant="default"
            size="md"
            leftSection={<IconAdjustmentsHorizontal size={18} aria-hidden="true" />}
          >
            {altri ? `Filtri (${altri})` : 'Filtri'}
          </Button>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack>
            <NativeSelect
              label="Ordina"
              data={opzioni(ORDINI)}
              value={f.ordine}
              onChange={(e) => imposta('ordine', e.currentTarget.value === 'titolo' ? null : e.currentTarget.value)}
            />
            <div>
              <Text size="sm" fw={500} mb={4}>
                Tipo
              </Text>
              <SegmentedControl
                aria-label="Tipo"
                data={opzioni(TIPI)}
                value={f.tipo}
                onChange={(v) => imposta('tipo', v === 'tutti' ? null : v)}
              />
            </div>
            <Checkbox
              label="Solo con edizioni speciali"
              checked={f.speciali}
              onChange={(e) => imposta('speciali', e.currentTarget.checked ? 'si' : null)}
            />
          </Stack>
        </Popover.Dropdown>
      </Popover>
    </div>
  )
}
