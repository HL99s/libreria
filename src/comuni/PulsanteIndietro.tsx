import { Button } from '@mantine/core'
import { IconArrowLeft } from '@tabler/icons-react'

/** In cima alle pagine che si aprono da un elenco. */
export const PulsanteIndietro = ({ torna }: { torna: () => void }) => (
  <Button
    variant="subtle"
    color="gray"
    ml={-12}
    mb="xs"
    c="var(--inchiostro)"
    leftSection={<IconArrowLeft size={18} aria-hidden="true" />}
    onClick={torna}
  >
    Indietro
  </Button>
)
