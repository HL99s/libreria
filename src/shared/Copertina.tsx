import type { ReactNode } from 'react'
import { senzaTipo } from '../domain/tipoSerie'
import { useCopertina } from '../services/copertine'
import stile from './Copertina.module.css'

const COLORI = [
  ['#d9412b', '#ffd9a8'],
  ['#1f4e8c', '#9fd0f2'],
  ['#e8b21e', '#7a2b12'],
  ['#5b3a8e', '#f3a6c0'],
  ['#1c7a72', '#f2e2a4'],
  ['#c7366f', '#ffe1e8'],
  ['#2b2f3a', '#e4573d'],
]
const RAGGI = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)
const PUNTI = Array.from({ length: 70 }, (_, i) => [i % 7, Math.floor(i / 7)])

const DISEGNI: ((c: string) => ReactNode)[] = [
  (c) => <circle cx="78" cy="104" r="46" fill={c} />,
  (c) =>
    RAGGI.map((a) => (
      <path
        key={a}
        fill={c}
        d={`M60 96 L${60 + 200 * Math.cos(a)} ${96 + 200 * Math.sin(a)} L${60 + 200 * Math.cos(a + 0.12)} ${96 + 200 * Math.sin(a + 0.12)}Z`}
      />
    )),
  (c) => PUNTI.map(([x, y]) => <circle key={x + '.' + y} cx={x * 20} cy={y * 20} r={y * 1.15} fill={c} />),
  (c) => <path fill={c} d="M0 130 L34 78 L58 112 L88 54 L120 108 V180 H0Z" />,
  (c) =>
    [70, 92, 114, 136, 158].map((y) => (
      <path key={y} fill="none" stroke={c} strokeWidth="7" d={`M-10 ${y} q17 -22 35 0 t35 0 t35 0 t35 0`} />
    )),
]

interface Props {
  titolo: string
  /** Nome del file, se la serie ha una copertina. */
  file?: string
  /** Immagine appena scelta, non ancora inviata. */
  src?: string
  /** Per Funko e LEGO: la foto si vede intera. */
  quadrata?: boolean
  children?: ReactNode
}

/** Copertina di una serie o foto di un oggetto; finché manca, un disegno che dipende dal titolo. */
export function Copertina({ titolo, file, src, quadrata, children }: Props) {
  const salvata = useCopertina(file)
  const immagine = src ?? salvata
  return (
    <span className={`${stile.copertina} ${quadrata ? stile.quadrata : ''}`}>
      {immagine ? <img src={immagine} alt="" /> : <Disegno nome={senzaTipo(titolo)} />}
      {children}
    </span>
  )
}

function Disegno({ nome }: { nome: string }) {
  const n = [...nome].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7)
  const piccolo = nome.length > 24 || nome.split(/\s+/).some((p) => p.length > 9)
  const [fondo, segno] = COLORI[n % COLORI.length]
  return (
    <span className={stile.disegno} style={{ background: fondo }} aria-hidden="true">
      <svg viewBox="0 0 120 176" preserveAspectRatio="xMidYMid slice">
        {DISEGNI[(n >>> 4) % DISEGNI.length](segno)}
      </svg>
      <span className={`${stile.titolo} ${piccolo ? stile.piccolo : ''}`}>{nome}</span>
    </span>
  )
}
