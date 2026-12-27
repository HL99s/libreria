import { completa, possedute, usciti } from '../../dominio/serie'
import type { Serie } from '../../dominio/tipi'
import stile from './Fascetta.module.css'

/** La fascetta di carta dei volumi giapponesi: dice quanti volumi ci sono. */
export function Fascetta({ serie: s }: { serie: Serie }) {
  const n = possedute(s).length
  const conta = s.usciti > 0 || !!s.segui
  const u = usciti(s)
  if (completa(s))
    return (
      <span className={`${stile.fascetta} ${stile.completa}`}>
        <b>{n}</b> {n === 1 ? 'volume unico' : 'completa'}
      </span>
    )
  return (
    <span className={stile.fascetta}>
      <b>{n}</b> {conta ? 'di ' + u : n === 1 ? 'volume' : 'volumi'}
      {conta && <i style={{ width: `${u ? (n / u) * 100 : 0}%` }} />}
    </span>
  )
}
