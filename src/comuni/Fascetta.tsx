import { completa, possedute } from '../dominio/serie'
import type { Serie } from '../dominio/tipi'
import stile from './Fascetta.module.css'

/** La fascetta di carta dei volumi giapponesi: dice quanti volumi ci sono. */
export function Fascetta({ serie: s }: { serie: Serie }) {
  const n = possedute(s).length
  const tutta = completa(s)
  const testo = tutta ? (n === 1 ? 'volume unico' : 'completa') : n === 1 ? 'volume' : 'volumi'
  return (
    <span className={`${stile.fascetta} ${tutta ? stile.completa : ''}`}>
      <b>{n}</b> {testo}
    </span>
  )
}
