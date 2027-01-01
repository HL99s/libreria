import { useState, type ReactNode } from 'react'
import { Button, Popover, Stack } from '@mantine/core'
import { IconAdjustmentsHorizontal } from '@tabler/icons-react'
import { ChiudiConIndietro } from '../../shared/indietro'

interface Props {
  /** Cosa c'è scritto sul pulsante. */
  nome?: string
  /** Quanti sono attivi. */
  accesi?: number
  children: ReactNode
}

/** Il pulsante "Filtri", o "Ordina", e il riquadro che apre. */
export function Filtri({ nome = 'Filtri', accesi, children }: Props) {
  const [aperto, setAperto] = useState(false)
  return (
    // con lo sfondo un tocco fuori chiude il riquadro e basta, senza aprire la serie che c'è sotto
    <Popover
      opened={aperto}
      onChange={setAperto}
      position="bottom-end"
      shadow="md"
      trapFocus
      returnFocus
      withOverlay
      // su un telefono girato è più alto dello schermo: si scorre la pagina per vederlo tutto
      hideDetached={false}
    >
      <Popover.Target>
        <Button
          variant="default"
          leftSection={<IconAdjustmentsHorizontal size={18} aria-hidden="true" />}
          onClick={() => setAperto(!aperto)}
        >
          {accesi ? `${nome} (${accesi})` : nome}
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        {aperto && <ChiudiConIndietro chiudi={() => setAperto(false)} />}
        <Stack>{children}</Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
