import { useRef } from 'react'
import { CloseButton, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'

interface Props {
  suggerimento: string
  valore: string
  cambia: (v: string) => void
}

export function CampoRicerca({ suggerimento, valore, cambia }: Props) {
  const campo = useRef<HTMLInputElement>(null)
  return (
    <TextInput
      ref={campo}
      type="search"
      autoComplete="off"
      aria-label="Cerca"
      placeholder={suggerimento}
      leftSection={<IconSearch size={18} aria-hidden="true" />}
      rightSection={
        valore && (
          <CloseButton
            size={40}
            iconSize={18}
            aria-label="Svuota la ricerca"
            onClick={() => {
              cambia('')
              campo.current?.focus()
            }}
          />
        )
      }
      value={valore}
      onChange={(e) => cambia(e.currentTarget.value)}
    />
  )
}
