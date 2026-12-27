import { Button } from '@mantine/core'
import { IconBooks, IconChartBar, IconSettings, IconShoppingBag } from '@tabler/icons-react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useIndietro } from '../comuni/indietro'
import { ultimaRicerca } from '../funzioni/collezione/ricerca'
import { dati } from '../servizi/archivio'
import { useDeposito } from '../servizi/deposito'
import { problema, SENZA_RETE, stato } from '../servizi/sincronizza'
import { Messaggi } from './Messaggi'
import { NuovaVersione } from './NuovaVersione'
import stile from './Struttura.module.css'
import { useSincronizzazione } from './useSincronizzazione'

const VOCI = [
  { a: '/', nome: 'Collezione', Icona: IconBooks },
  { a: '/comprare', nome: 'Da comprare', Icona: IconShoppingBag },
  { a: '/riepilogo', nome: 'Riepilogo', Icona: IconChartBar },
  { a: '/impostazioni', nome: 'Impostazioni', Icona: IconSettings },
]

/** Navigazione, in basso su telefono e a sinistra su PC, intorno alla pagina aperta. */
export function Struttura() {
  const scritta = useDeposito(stato)
  const errore = useDeposito(problema)
  const senzaRete = SENZA_RETE.test(errore)
  const ricerca = useDeposito(ultimaRicerca)
  const { pathname } = useLocation()
  useSincronizzazione(useDeposito(dati), scritta, pathname)
  useIndietro()

  return (
    <div className={stile.struttura} data-senza-rete={senzaRete || undefined}>
      <nav className={stile.barra} aria-label="Principale">
        <span className={stile.nome}>Libreria</span>
        {VOCI.map(({ a, nome, Icona }) => (
          <NavLink key={a} to={a === '/' ? { pathname: a, search: ricerca } : a} end className={stile.voce}>
            <Icona size={22} stroke={1.8} aria-hidden="true" />
            {nome}
          </NavLink>
        ))}
        <Link to="/impostazioni" className={stile.stato}>
          <span id="stato">{scritta}</span>
        </Link>
      </nav>
      <main className={stile.pagina}>
        <NuovaVersione />
        {/* sul telefono la scritta non c'è sempre: compare solo quando serve fare qualcosa */}
        {errore && !senzaRete && pathname !== '/impostazioni' && (
          <div className={`${stile.riquadro} ${stile.problema}`} role="status">
            <span>{errore}</span>
            <Button component={Link} to="/impostazioni" variant="default">
              Apri le impostazioni
            </Button>
          </div>
        )}
        <Outlet />
      </main>
      {/* sta sopra la barra e non sposta la pagina: in negozio la rete va e viene mentre si tocca l'elenco */}
      {senzaRete && (
        <div className={stile.senzaRete} role="status">
          {errore}
        </div>
      )}
      <Messaggi />
      <ScrollRestoration />
    </div>
  )
}
