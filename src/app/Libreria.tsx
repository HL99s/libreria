import { useState } from 'react'
import { Avviso, type Messaggio } from '../componenti/Avviso'
import { parole, trovata } from '../dominio/ricerca'
import { elenco } from '../dominio/serie'
import { oggi } from '../dominio/testi'
import { ModificaSerie } from '../finestre/ModificaSerie'
import { ModificaVolume } from '../finestre/ModificaVolume'
import { Scollega } from '../finestre/Scollega'
import { dati } from '../servizi/archivio'
import { useDeposito } from '../servizi/deposito'
import { collegato } from '../servizi/dispositivo'
import { chiaveDaRifare, sincronizza, stato } from '../servizi/sincronizza'
import { Collezione } from '../viste/collezione/Collezione'
import { DaComprare } from '../viste/DaComprare'
import { Riepilogo } from '../viste/Riepilogo'
import { Uscite } from '../viste/Uscite'
import { eliminaSerie, segnaComprato } from './azioni'
import stile from './Libreria.module.css'
import { NuovaVersione } from './NuovaVersione'
import { Testata, type Vista } from './Testata'
import { useSincronizzazione } from './useSincronizzazione'

/** Finestra aperta sopra la vista. */
type Finestra =
  { tipo: 'serie'; id: string | null } | { tipo: 'volume'; id: string; n: number | null } | { tipo: 'scollega' }

/** L'app dopo l'accesso: quale vista si vede e quale finestra è aperta. */
export function Libreria({ esci }: { esci: () => void }) {
  const d = useDeposito(dati)
  const scritta = useDeposito(stato)
  const [vista, setVista] = useState<Vista>('collezione')
  const [cerca, setCerca] = useState('')
  // null = nessuna scelta, '' = chiusa apposta (anche se è l'unica trovata)
  const [aperta, setAperta] = useState<string | null>(null)
  const [finestra, setFinestra] = useState<Finestra | null>(null)
  const [messaggio, setMessaggio] = useState<Messaggio | null>(null)

  const tutte = elenco(d)
  useSincronizzazione(d, scritta, vista)

  const p = parole(cerca)
  const trovate = tutte.filter(([, s]) => trovata(s, p))
  const modifica = (id: string) => setFinestra({ tipo: 'serie', id })
  const chiudi = () => setFinestra(null)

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
        {vista === 'comprare' && (
          <DaComprare voci={trovate} suComprato={(...volume) => setMessaggio(segnaComprato(...volume))} />
        )}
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
        <ModificaSerie
          id={finestra.id}
          titoloProposto={cerca.trim()}
          chiudi={chiudi}
          suCreata={(id) => {
            setVista('collezione')
            setAperta(id)
          }}
          suElimina={(id) => {
            chiudi()
            setMessaggio(eliminaSerie(id))
          }}
        />
      )}
      {finestra?.tipo === 'volume' && <ModificaVolume id={finestra.id} n={finestra.n} chiudi={chiudi} />}
      {finestra?.tipo === 'scollega' && <Scollega chiudi={chiudi} />}
      <Avviso messaggio={messaggio} chiudi={() => setMessaggio(null)} />
    </>
  )
}
