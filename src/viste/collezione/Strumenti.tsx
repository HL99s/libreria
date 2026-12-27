import { FILTRI, ORDINI, type Filtro, type Ordine } from '../../dominio/ricerca'
import stile from './Strumenti.module.css'

interface Props {
  quante: number
  ordine: Ordine
  setOrdine: (o: Ordine) => void
  filtri: Filtro[]
  suFiltro: (f: Filtro) => void
}

/** Numero di serie, ordine e filtri sopra la collezione. */
export function Strumenti({ quante, ordine, setOrdine, filtri, suFiltro }: Props) {
  return (
    <div id="strumenti" className={stile.strumenti}>
      <div className={stile.riga}>
        <span id="quante" role="status">
          {quante} serie
        </span>
        <label>
          Ordina
          <select id="ordine" value={ordine} onChange={(e) => setOrdine(e.target.value as Ordine)}>
            {Object.entries(ORDINI).map(([k, o]) => (
              <option key={k} value={k}>
                {o.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div id="filtri" className="scelte" role="group" aria-label="Filtri">
        {(Object.keys(FILTRI) as Filtro[]).map((k) => (
          <button key={k} data-filtro={k} aria-pressed={filtri.includes(k)} onClick={() => suFiltro(k)}>
            {FILTRI[k].nome}
          </button>
        ))}
      </div>
    </div>
  )
}
