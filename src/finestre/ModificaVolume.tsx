import { useState, type FormEvent } from 'react'
import { dati } from '../servizi/archivio'
import { cambia } from '../servizi/modifiche'
import { aggiuntoIl, edizioni, etichette, salvaVolume } from '../dominio/serie'
import { daElenco, dataEstesa, giorno } from '../dominio/testi'
import { REGULAR } from '../dominio/tipi'
import { Finestra, Pulsanti } from '../componenti/Finestra'
import stile from './ModificaVolume.module.css'

const RAPIDE = [REGULAR, 'Variant', 'Limited', 'Deluxe', 'Box']

/** Edizioni possedute e da comprare di un volume; `n` null = volume da aggiungere. */
export function ModificaVolume({ id, n, chiudi }: { id: string; n: number | null; chiudi: () => void }) {
  const [s] = useState(() => dati.get().serie[id])
  const [ho, setHo] = useState(() => (n ? edizioni(s, n).join(', ') : REGULAR))
  const [voglio, setVoglio] = useState(() => (n ? etichette(s.cerca, n).join(', ') : ''))
  const quando = n && aggiuntoIl(s, n)

  function salva(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const numero = n || Number(new FormData(e.currentTarget).get('numero'))
    cambia(id, (x) => salvaVolume(x, numero, { ho, voglio }, !n, s))
    chiudi()
  }

  return (
    <Finestra id="schedaVolume" chiudi={chiudi}>
      <form onSubmit={salva}>
        <div>
          <h2>
            {s.titolo} {n}
          </h2>
          <p id="quando" className={stile.quando}>
            {quando ? 'In libreria dal ' + dataEstesa(giorno(quando)) : ''}
          </p>
        </div>
        {!n && (
          <label>
            Volume numero
            <input name="numero" type="number" inputMode="numeric" min={1} max={999} required />
          </label>
        )}
        <Edizioni nome="ho" titolo="Edizioni che ho" valore={ho} cambia={setHo} />
        <Edizioni nome="voglio" titolo="Edizioni da comprare" valore={voglio} cambia={setVoglio} />
        <Pulsanti>
          <button type="button" className="testo" onClick={chiudi}>
            Annulla
          </button>
          <button className="pieno">Salva</button>
        </Pulsanti>
      </form>
    </Finestra>
  )
}

interface PropsEdizioni {
  nome: string
  titolo: string
  valore: string
  cambia: (v: string) => void
}
/** Campo libero con i pulsanti rapidi, che aggiungono o tolgono l'etichetta dal testo. */
function Edizioni({ nome, titolo, valore, cambia }: PropsEdizioni) {
  const scelte = daElenco(valore)
  return (
    <div className={stile.campo}>
      <label>
        {titolo}
        <input
          id={nome}
          autoComplete="off"
          placeholder="Nessuna"
          value={valore}
          onChange={(e) => cambia(e.target.value)}
        />
      </label>
      <div className="scelte" data-per={nome}>
        {RAPIDE.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={scelte.includes(e)}
            onClick={() => cambia((scelte.includes(e) ? scelte.filter((x) => x !== e) : [...scelte, e]).join(', '))}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
