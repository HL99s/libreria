import { IconBooks, IconChartBar, IconSettings, IconShoppingBag } from '@tabler/icons-react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { Messaggi } from './Messaggi'
import stile from './Struttura.module.css'

const VOCI = [
  { a: '/', nome: 'Collezione', Icona: IconBooks },
  { a: '/comprare', nome: 'Da comprare', Icona: IconShoppingBag },
  { a: '/riepilogo', nome: 'Riepilogo', Icona: IconChartBar },
  { a: '/impostazioni', nome: 'Impostazioni', Icona: IconSettings },
]

/** Navigazione, in basso su telefono e a sinistra su PC, intorno alla pagina aperta. */
export function Struttura() {
  return (
    <div className={stile.struttura}>
      <nav className={stile.barra} aria-label="Principale">
        <span className={stile.nome}>Libreria</span>
        {VOCI.map(({ a, nome, Icona }) => (
          <NavLink key={a} to={a} end className={stile.voce}>
            <Icona size={22} stroke={1.8} aria-hidden="true" />
            {nome}
          </NavLink>
        ))}
      </nav>
      <main className={stile.pagina}>
        <Outlet />
      </main>
      <Messaggi />
      <ScrollRestoration />
    </div>
  )
}
