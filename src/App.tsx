import { useEffect, useState } from 'react'
import stile from './App.module.css'
import { Accesso } from './componenti/Accesso'
import { Avviso, type Messaggio } from './componenti/Avviso'
import { NuovaVersione } from './componenti/NuovaVersione'
import { Scollega } from './componenti/Scollega'
import { SchedaSerie } from './componenti/SchedaSerie'
import { SchedaVolume } from './componenti/SchedaVolume'
import { Testata, type Vista } from './componenti/Testata'
import { cambia, collegato, dati } from './dati/archivio'
import { caricaCopertine } from './dati/copertine'
import { usa } from './dati/deposito'
import { daInviare, soloQui } from './dati/dispositivo'
import { parole, trovata } from './dati/ricerca'
import { annullaCompra, attive, compra, elenco, elimina } from './dati/serie'
import { chiaveDaRifare, sincronizza, stato } from './dati/sincronizza'
import { oggi } from './dati/testi'
import { REGULAR } from './dati/tipi'
import { Collezione } from './viste/Collezione'
import { DaComprare } from './viste/DaComprare'
import { Riepilogo } from './viste/Riepilogo'
import { Uscite } from './viste/Uscite'

/** Finestra aperta sopra la vista. */
type Finestra = { tipo: 'serie'; id: string | null } | { tipo: 'volume'; id: string; n: number | null } | { tipo: 'scollega' }

export function App() {
  const [dentro, setDentro] = useState(() => collegato() || soloQui.get())
  return dentro ? (
    <Libreria esci={() => setDentro(false)} />
  ) : (
    <Accesso entra={() => setDentro(true)} />
  )
}

function Libreria({ esci }: { esci: () => void }) {
  const d = usa(dati)
  const scritta = usa(stato)
  const [vista, setVista] = useState<Vista>('collezione')
  const [cerca, setCerca] = useState('')
  // null = nessuna scelta, '' = chiusa apposta (anche se è l'unica trovata)
  const [aperta, setAperta] = useState<string | null>(null)
  const [finestra, setFinestra] = useState<Finestra | null>(null)
  const [messaggio, setMessaggio] = useState<Messaggio | null>(null)

  useEffect(() => {
    const visibile = () => {
      if (!document.hidden || daInviare.get()) sincronizza()
    }
    sincronizza()
    addEventListener('online', sincronizza)
    document.addEventListener('visibilitychange', visibile)
    return () => {
      removeEventListener('online', sincronizza)
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [])

  const tutte = elenco(d)
  // anche a ogni cambio di stato o di vista: così si ritenta con quelle non arrivate
  useEffect(() => {
    caricaCopertine(elenco(d).map(([, s]) => s.cop))
  }, [d, scritta, vista])

  const p = parole(cerca)
  const trovate = tutte.filter(([, s]) => trovata(s, p))
  const modifica = (id: string) => setFinestra({ tipo: 'serie', id })
  const chiudi = () => setFinestra(null)

  function comprato(id: string, n: number, e: string) {
    const s = d.serie[id]
    const scelto = attive(s.cerca).includes(n + '|' + e)
    cambia(id, (x) => compra(x, n, e))
    setMessaggio({
      testo: `${s.titolo} ${n}${e === REGULAR ? '' : ' ' + e} comprato`,
      annulla: () => cambia(id, (x) => annullaCompra(x, n, e, scelto)),
    })
  }
  function eliminata(id: string) {
    chiudi()
    cambia(id, (x) => elimina(x, true))
    setMessaggio({ testo: d.serie[id].titolo + ' eliminata', annulla: () => cambia(id, (x) => elimina(x, false)) })
  }

  return (
    <>
      <div id="app" className={stile.app}>
        <Testata
          stato={scritta}
          suStato={() => (chiaveDaRifare() ? esci() : sincronizza())}
          suNuova={() => setFinestra({ tipo: 'serie', id: null })}
          cerca={cerca}
          setCerca={(t) => {
            setCerca(t)
            setAperta(null)
          }}
          vista={vista}
          setVista={(v) => {
            setVista(v)
            scrollTo(0, 0)
          }}
          conUscite={tutte.some(([, s]) => s.prossima > oggi())}
        />
        <NuovaVersione />
        {vista === 'collezione' && (
          <Collezione
            voci={trovate}
            vuota={!tutte.length}
            parole={p}
            aperta={aperta}
            setAperta={setAperta}
            suModifica={modifica}
            suVolume={(id, n) => setFinestra({ tipo: 'volume', id, n })}
          />
        )}
        {vista === 'comprare' && <DaComprare voci={trovate} suComprato={comprato} />}
        {vista === 'uscite' && <Uscite voci={trovate} suModifica={modifica} />}
        {vista === 'riepilogo' && (
          <Riepilogo
            serie={tutte.map(([, s]) => s)}
            // senza chiave la collezione è solo qui: toglierla vorrebbe dire perderla
            suScollega={collegato() ? () => setFinestra({ tipo: 'scollega' }) : undefined}
          />
        )}
      </div>

      {finestra?.tipo === 'serie' && (
        <SchedaSerie
          id={finestra.id}
          titoloProposto={cerca.trim()}
          chiudi={chiudi}
          suCreata={(id) => {
            setVista('collezione')
            setAperta(id)
          }}
          suElimina={eliminata}
        />
      )}
      {finestra?.tipo === 'volume' && <SchedaVolume id={finestra.id} n={finestra.n} chiudi={chiudi} />}
      {finestra?.tipo === 'scollega' && <Scollega chiudi={chiudi} />}
      <Avviso messaggio={messaggio} chiudi={() => setMessaggio(null)} />
    </>
  )
}
