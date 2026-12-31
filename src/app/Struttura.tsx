import { useEffect, useState } from 'react'
import { Button } from '@mantine/core'
import {
  IconAlertTriangle,
  IconBooks,
  IconChartBar,
  IconHistory,
  IconSettings,
  IconShoppingBag,
} from '@tabler/icons-react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { FinestraChiave } from '../shared/Chiave'
import { ultimaCollezione } from '../shared/collezione'
import { useIndietro } from '../shared/indietro'
import { usePc } from '../shared/schermo'
import { COLLEZIONI } from '../domain/collezioni'
import { dimenticaSpunte } from '../features/acquisti/spunte'
import { dati } from '../services/archivio'
import { useDeposito } from '../services/deposito'
import { problema, SENZA_RETE, sincronizza, stato } from '../services/sincronizza'
import { Altro } from './Altro'
import { Messaggi } from './Messaggi'
import { NuovaVersione } from './NuovaVersione'
import stile from './Struttura.module.css'
import { useSincronizzazione } from './useSincronizzazione'

const VOCI = [
  { a: '/', nome: 'Collezione', Icona: IconBooks },
  { a: '/comprare', nome: 'Da comprare', Icona: IconShoppingBag },
  { a: '/riepilogo', nome: 'Riepilogo', Icona: IconChartBar },
  { a: '/cronologia', nome: 'Cronologia', Icona: IconHistory },
  { a: '/impostazioni', nome: 'Impostazioni', Icona: IconSettings },
]
/** Quante stanno nella barra del telefono; le altre sono in "Altro". */
const SUL_TELEFONO = 3
/** Gli errori che si risolvono con un'altra chiave: vedi `services/github.ts`. */
const CHIAVE = /^(Chiave|La chiave) /

/** Navigazione, in basso su telefono e a sinistra su PC, intorno alla pagina aperta. */
export function Struttura() {
  const scritta = useDeposito(stato)
  const errore = useDeposito(problema)
  const senzaRete = SENZA_RETE.test(errore)
  // mentre si ritenta la scritta torna normale
  const guasto = errore && scritta === errore ? (senzaRete ? 'rete' : 'grave') : undefined
  const [chiave, setChiave] = useState(false)
  const collezione = useDeposito(ultimaCollezione)
  const { pathname } = useLocation()
  // una serie o un oggetto fanno parte della collezione, anche se la pagina è un'altra
  const dettaglio = /^\/(serie|oggetto)\//.test(pathname)
  const inCollezione = Object.values(COLLEZIONI).some((c) => c.a === pathname)
  useSincronizzazione(useDeposito(dati), scritta, pathname)
  useIndietro()
  // aprendo una scheda da "Da comprare" e tornando indietro le spunte si ritrovano
  const spunteUtili = dettaglio || pathname === '/comprare'
  useEffect(() => {
    if (!spunteUtili) dimenticaSpunte()
  }, [spunteUtili])
  const pc = usePc()

  return (
    <div className={stile.struttura} data-senza-rete={senzaRete || undefined}>
      <nav className={stile.barra} aria-label="Principale">
        <span className={stile.nome}>Libreria</span>
        {VOCI.slice(0, pc ? undefined : SUL_TELEFONO).map(({ a, nome, Icona }) => (
          <Link
            key={a}
            to={a === '/' ? collezione : a}
            aria-current={
              (a === '/' ? inCollezione : a === pathname) ? 'page' : a === '/' && dettaglio ? 'true' : undefined
            }
            className={stile.voce}
          >
            <Icona size={22} stroke={1.8} aria-hidden="true" />
            {nome}
          </Link>
        ))}
        {!pc && <Altro voci={VOCI.slice(SUL_TELEFONO)} />}
        <Link to="/impostazioni" className={stile.stato} data-errore={guasto}>
          {guasto && <IconAlertTriangle size={18} aria-hidden="true" />}
          <span id="stato">{scritta}</span>
        </Link>
      </nav>
      <main className={stile.pagina}>
        {/* solo quando serve fare qualcosa; per la rete assente basta l'avviso in basso */}
        {errore && !senzaRete && pathname !== '/impostazioni' && (
          <div className={stile.riquadro} role="status">
            <span>{errore}</span>
            {CHIAVE.test(errore) ? (
              <Button variant="default" onClick={() => setChiave(true)}>
                Inserisci una nuova chiave
              </Button>
            ) : (
              <Button variant="default" loading={!guasto} onClick={() => void sincronizza()}>
                Riprova
              </Button>
            )}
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
      {chiave && <FinestraChiave chiudi={() => setChiave(false)} />}
      <Messaggi />
      <NuovaVersione />
      <ScrollRestoration />
    </div>
  )
}
