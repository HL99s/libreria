import { completa, mancanti, possedute } from '../dominio/serie'
import type { Serie } from '../dominio/tipi'
import stile from './Fascetta.module.css'

/** La fascetta di carta dei volumi giapponesi: dice quanti volumi ci sono. */
export function Fascetta({ serie: s }: { serie: Serie }) {
  const n = possedute(s).length
  const tutta = completa(s)
  const unico = tutta && n === 1 && !mancanti(s).length
  return (
    <span className={`${stile.fascetta} ${tutta ? stile.completa : ''}`}>
      {unico ? (
        'volume unico'
      ) : tutta ? (
        <>
          completa · <b>{n}</b>
        </>
      ) : (
        <>
          <b>{n}</b> {n === 1 ? 'volume' : 'volumi'}
        </>
      )}
    </span>
  )
}
