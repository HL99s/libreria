import { completa, copie, mancanti } from '../../domain/serie'
import type { Serie } from '../../domain/tipi'
import stile from './Fascetta.module.css'

/** La fascetta di carta dei volumi giapponesi: dice quanti volumi ci sono, contando ogni edizione e gli extra. */
export function Fascetta({ serie: s }: { serie: Serie }) {
  const n = copie(s)
  const tutta = completa(s)
  const unico = tutta && n === 1 && !mancanti(s).length
  return (
    <span className={`${stile.fascetta} ${tutta ? stile.completa : ''}`}>
      {unico ? (
        'Volume unico'
      ) : tutta ? (
        <>
          Completa · <b>{n}</b>
        </>
      ) : (
        <>
          <b>{n}</b> {n === 1 ? 'volume' : 'volumi'}
        </>
      )}
    </span>
  )
}
