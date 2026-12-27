import stile from './Testata.module.css'

const VISTE = { collezione: 'Collezione', comprare: 'Da comprare', uscite: 'Uscite', riepilogo: 'Riepilogo' }
export type Vista = keyof typeof VISTE

interface Props {
  stato: string
  suStato: () => void
  suNuova: () => void
  cerca: string
  setCerca: (t: string) => void
  vista: Vista
  setVista: (v: Vista) => void
  conUscite: boolean
}

export function Testata({ stato, suStato, suNuova, cerca, setCerca, vista, setVista, conUscite }: Props) {
  const viste = (Object.keys(VISTE) as Vista[]).filter((v) => v !== 'uscite' || conUscite || vista === v)
  return (
    <header className={stile.testata}>
      <h1>Libreria</h1>
      <button className={`testo ${stile.stato}`} onClick={suStato}>
        <span id="stato" role="status">
          {stato}
        </span>
      </button>
      <button id="nuova" className="pieno" aria-label="Aggiungi una serie" onClick={suNuova}>
        + Serie
      </button>
      <input
        id="cerca"
        type="search"
        autoComplete="off"
        placeholder="Cerca una serie o un'edizione"
        aria-label="Cerca una serie o un'edizione"
        hidden={vista === 'riepilogo'}
        value={cerca}
        onChange={(e) => setCerca(e.target.value)}
      />
      <nav className={stile.viste}>
        {viste.map((v) => (
          <button key={v} data-vista={v} aria-current={v === vista ? 'page' : undefined} onClick={() => setVista(v)}>
            {VISTE[v]}
          </button>
        ))}
      </nav>
    </header>
  )
}
