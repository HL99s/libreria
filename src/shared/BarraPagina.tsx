import type { ReactNode } from 'react'
import { Button, Group } from '@mantine/core'
import { IconArrowLeft, IconPencil } from '@tabler/icons-react'

interface Props {
  torna: () => void
  modifica: () => void
  /** Quanto è largo il contenuto sotto, sul PC: "Modifica" finisce dove finisce lui. */
  larghezza: number
}

/** Senza riquadro: in queste pagine l'azione più frequente è un'altra. */
const Comando = ({ icona, children, ...altro }: { icona: ReactNode; children: string; onClick: () => void }) => (
  <Button variant="subtle" color="gray" c="var(--inchiostro)" mih={44} mx={-12} px={12} leftSection={icona} {...altro}>
    {children}
  </Button>
)

/** In cima alle pagine che si aprono da un elenco. */
export const BarraPagina = ({ torna, modifica, larghezza }: Props) => (
  <Group justify="space-between" mb="xs" maw={larghezza}>
    <Comando icona={<IconArrowLeft size={18} aria-hidden="true" />} onClick={torna}>
      Indietro
    </Comando>
    <Comando icona={<IconPencil size={18} aria-hidden="true" />} onClick={modifica}>
      Modifica
    </Comando>
  </Group>
)
