import { Fragment } from 'react'
import { edizioni, etichette, mancanti, possedute, usciti } from '../../dominio/serie'
import { dataEstesa, inTesto } from '../../dominio/testi'
import { REGULAR, type Serie } from '../../dominio/tipi'
import stile from './CartaSerie.module.css'
import { Copertina } from '../../componenti/Copertina'
import comune from '../../componenti/Schede.module.css'

const quanti = (n: number, uno: string, molti: string) => (n ? (n === 1 ? '1 ' + uno : n + ' ' + molti) : '')

function situazione(s: Serie, conta: boolean) {
  const p = possedute(s)
  const m = mancanti(s)
  if (conta && !m.length && usciti(s)) return s.conclusa ? 'Completa' : 'In pari'
  if (s.segui) return (m.length === 1 ? 'Manca il ' : 'Mancano ') + inTesto(m)
  return p.length ? 'Ho ' + (p.length === 1 ? 'il ' : '') + inTesto(p) : 'Nessun volume'
}

interface Props {
  serie: Serie
  aperta: boolean
  trovataPer: string
  suTocco: () => void
  suVolume: (n: number | null) => void
  suModifica: () => void
}

export function CartaSerie({ serie: s, aperta, trovataPer, suTocco, suVolume, suModifica }: Props) {
  const p = possedute(s)
  const u = usciti(s)
  const conta = !!s.segui || s.usciti > 0
  const extra = etichette(s.ed, '')
  const speciali = p.filter((n) => edizioni(s, n).some((e) => e !== REGULAR))
  const note = [
    situazione(s, conta),
    quanti(speciali.length, 'speciale', 'speciali'),
    quanti(extra.length, 'extra', 'extra'),
    trovataPer && 'trovata per: ' + trovataPer,
  ]

  return (
    <article className={comune.scheda}>
      <button className={`${comune.testa} ${comune.conCopertina}`} aria-expanded={aperta} onClick={suTocco}>
        <Copertina serie={s} />
        <b>{s.titolo}</b>
        <span>{conta ? `${p.length}/${u}` : p.length}</span>
        <small>{note.filter(Boolean).join(' · ')}</small>
        {conta && (
          <span className={stile.barra}>
            <i style={{ width: (u ? (p.length / u) * 100 : 0) + '%' }} />
          </span>
        )}
      </button>
      {aperta && (
        <>
          {(s.editore || s.aggiunta) && (
            <p className={stile.dettagli}>
              {[s.editore, s.aggiunta && 'in libreria dal ' + dataEstesa(s.aggiunta)].filter(Boolean).join(' · ')}
            </p>
          )}
          <div className={`${comune.volumi} ${stile.volumi}`}>
            {(s.segui ? Array.from({ length: u }, (_, i) => i + 1) : p).map((n) => (
              <Volume key={n} n={n} edizioni={edizioni(s, n)} suTocco={() => suVolume(n)} />
            ))}
            <button className={stile.altro} aria-label="Aggiungi un volume" onClick={() => suVolume(null)}>
              +
            </button>
          </div>
          {(speciali.length > 0 || extra.length > 0) && (
            <dl className={stile.edizioni}>
              {speciali.map((n) => (
                <Fragment key={n}>
                  <dt>{n}</dt>
                  <dd>{edizioni(s, n).join(', ')}</dd>
                </Fragment>
              ))}
              {extra.length > 0 && (
                <>
                  <dt>Extra</dt>
                  <dd>{extra.join(', ')}</dd>
                </>
              )}
            </dl>
          )}
          <button className={`testo ${stile.modifica}`} onClick={suModifica}>
            Modifica serie
          </button>
        </>
      )}
    </article>
  )
}

function Volume({ n, edizioni: e, suTocco }: { n: number; edizioni: string[]; suTocco: () => void }) {
  const regular = e.includes(REGULAR)
  const speciale = e.some((x) => x !== REGULAR)
  const tipo = regular && speciale ? stile.entrambe : speciale ? stile.speciale : regular ? stile.regular : undefined
  return (
    <button className={tipo} aria-label={`Volume ${n}: ${e.join(', ') || 'mancante'}`} onClick={suTocco}>
      {n}
    </button>
  )
}
