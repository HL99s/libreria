import type { ReactNode } from 'react'
import { Lista } from '../componenti/Lista'
import comune from '../componenti/Schede.module.css'
import { riepilogo, type Riga } from '../dominio/riepilogo'
import { dataEstesa, inTesto } from '../dominio/testi'
import type { Serie } from '../dominio/tipi'
import stile from './Riepilogo.module.css'

const numero = (n: number) => n.toLocaleString('it-IT')

/** Senza `suScollega` il pulsante per scollegare il dispositivo non compare. */
export function Riepilogo({ serie, suScollega }: { serie: Serie[]; suScollega?: () => void }) {
  const r = riepilogo(serie)
  return (
    <Lista>
      <section className={stile.dati}>
        <Dato n={r.serie} testo="serie" />
        <Dato n={r.volumi} testo="volumi diversi" />
        <Dato n={r.copie} testo="copie in tutto" />
        <Dato n={r.speciali} testo="edizioni speciali" />
        <Dato n={r.complete} testo="serie complete" />
        <Dato n={r.comprare} testo="da comprare" />
      </section>
      <Barre titolo="Copie per edizione" righe={r.edizioni} />
      <Barre titolo="Serie per editore" righe={r.editori} />
      <Barre titolo="Serie con più volumi" righe={r.top} />
      {r.recenti.length > 0 && (
        <Riquadro titolo="Ultimi aggiunti">
          <ul className={stile.recenti}>
            {r.recenti.map((g) => (
              <li key={g.giorno + g.titolo}>
                <b>
                  {g.titolo} {inTesto(g.volumi)}
                </b>
                <small>{dataEstesa(g.giorno)}</small>
              </li>
            ))}
          </ul>
        </Riquadro>
      )}
      {suScollega && (
        <button className={`testo rosso ${stile.scollega}`} onClick={suScollega}>
          Scollega questo dispositivo
        </button>
      )}
    </Lista>
  )
}

function Dato({ n, testo }: { n: number; testo: string }) {
  return (
    <div className={stile.dato}>
      <b>{numero(n)}</b>
      <span>{testo}</span>
    </div>
  )
}

function Riquadro({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <section className={`${comune.scheda} ${stile.riquadro}`}>
      <h2>{titolo}</h2>
      {children}
    </section>
  )
}

function Barre({ titolo, righe }: { titolo: string; righe: Riga[] }) {
  if (!righe.length) return null
  const max = Math.max(...righe.map((x) => x[1]))
  return (
    <Riquadro titolo={titolo}>
      <ul className={stile.barre}>
        {righe.map(([nome, n]) => (
          <li key={nome}>
            <span>{nome}</span>
            <b>{numero(n)}</b>
            <span className={stile.binario} aria-hidden="true">
              <i style={{ width: (n / max) * 100 + '%' }} />
            </span>
          </li>
        ))}
      </ul>
    </Riquadro>
  )
}
