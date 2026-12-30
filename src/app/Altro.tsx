import { useState } from 'react'
import { Menu, UnstyledButton } from '@mantine/core'
import { IconDots, type Icon } from '@tabler/icons-react'
import { Link, useLocation } from 'react-router'
import { useChiudiConIndietro } from '../shared/indietro'
import stile from './Struttura.module.css'

interface Props {
  voci: { a: string; nome: string; Icona: Icon }[]
}

/** Sul telefono, le pagine che non stanno nella barra: si aprono in un menù sopra il pulsante. */
export function Altro({ voci }: Props) {
  const [aperto, setAperto] = useState(false)
  const { pathname } = useLocation()
  return (
    // con lo sfondo un tocco fuori chiude il menù e basta, senza premere ciò che c'è sotto
    <Menu opened={aperto} onChange={setAperto} position="top-end" width={220} withOverlay>
      <Menu.Target>
        <UnstyledButton className={stile.voce} data-attiva={voci.some((v) => v.a === pathname) || undefined}>
          <IconDots size={22} stroke={1.8} aria-hidden="true" />
          Altro
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        {aperto && <ConIndietro chiudi={() => setAperto(false)} />}
        {voci.map(({ a, nome, Icona }) => (
          <Menu.Item
            key={a}
            component={Link}
            to={a}
            className={stile.voceMenu}
            aria-current={a === pathname ? 'page' : undefined}
            leftSection={<Icona size={22} stroke={1.8} aria-hidden="true" />}
          >
            {nome}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

function ConIndietro({ chiudi }: { chiudi: () => void }) {
  useChiudiConIndietro(chiudi)
  return null
}
