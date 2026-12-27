import { Copertina } from '../componenti/Copertina'
import { Lista } from '../componenti/Lista'
import comune from '../componenti/Schede.module.css'
import { daComprare } from '../dominio/serie'
import { REGULAR, type Voce } from '../dominio/tipi'
import stile from './DaComprare.module.css'

export function DaComprare({
  voci,
  suComprato,
}: {
  voci: Voce[]
  suComprato: (id: string, n: number, e: string) => void
}) {
  const l = voci.map(([id, s]) => ({ id, s, volumi: daComprare(s) })).filter((x) => x.volumi.length)
  return (
    <Lista vuoto={!l.length && 'Niente da comprare. Per aggiungere un volume, aprilo dalla collezione.'}>
      {l.map(({ id, s, volumi }) => (
        <article key={id} className={comune.scheda}>
          <div className={`${comune.testa} ${comune.conCopertina}`}>
            <Copertina serie={s} />
            <b>{s.titolo}</b>
            <span>{volumi.length}</span>
          </div>
          <div className={`${comune.volumi} ${stile.volumi}`}>
            {volumi.map(([n, e]) => (
              <button
                key={n + '|' + e}
                aria-label={`Segna comprato: volume ${n} ${e}`}
                onClick={() => suComprato(id, n, e)}
              >
                {n + (e === REGULAR ? '' : ' ' + e)}
              </button>
            ))}
          </div>
        </article>
      ))}
    </Lista>
  )
}
