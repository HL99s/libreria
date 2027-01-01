import type { ReactNode } from 'react'
import { SegmentedControl, Title } from '@mantine/core'
import { Link, useSearchParams } from 'react-router'
import { useOggetti, useVoci } from '../../shared/collezione'
import { COLLEZIONI, diSerie } from '../../domain/collezioni'
import { posseduto } from '../../domain/oggetti'
import { riepilogo, riepilogoFunko, riepilogoLego, type Riga as Conto } from '../../domain/riepilogo'
import { copie } from '../../domain/serie'
import { numero } from '../../domain/testi'
import { TIPI, tipoDi, type Tipo } from '../../domain/tipoSerie'
import type { Oggetto } from '../../domain/tipi'
import stile from './PaginaRiepilogo.module.css'

/** Quanto c'è in ogni collezione. Ogni voce apre l'elenco che ha contato. */
export function PaginaRiepilogo() {
  const serie = useVoci()
  const funko = useOggetti('funko')
  const lego = useOggetti('lego')
  const [indirizzo, setIndirizzo] = useSearchParams()
  const di = (t: Tipo) => serie.filter(([, s]) => tipoDi(s) === t)
  const volumi = (t: Tipo) => di(t).reduce((a, [, s]) => a + copie(s), 0)
  const quanti = (l: [string, Oggetto][]) => l.filter(([, o]) => posseduto(o)).length
  const conSerie = TIPI.filter((t) => di(t).length)
  // ogni collezione ha il suo elenco: contate insieme, il numero non sarebbe quello che si apre
  const presenti = [
    ...conSerie,
    ...(quanti(funko) ? (['funko'] as const) : []),
    ...(quanti(lego) ? (['lego'] as const) : []),
  ]
  const tipo = presenti.find((t) => t === indirizzo.get('di')) ?? presenti[0]
  const r = tipo && diSerie(tipo) && riepilogo(di(tipo))
  const f = tipo === 'funko' && riepilogoFunko(funko.map(([, o]) => o))
  const g = tipo === 'lego' && riepilogoLego(lego)
  const elenco = (filtri = {}) => `${COLLEZIONI[tipo].a}?${new URLSearchParams(filtri)}`
  return (
    <>
      <Title order={1} mb="lg">
        Riepilogo
      </Title>
      <dl className={stile.dati} aria-label="Collezioni">
        {/* con un tipo solo ripeterebbe il numero accanto */}
        {conSerie.length > 1 && (
          <Dato
            className={stile.tutti}
            n={volumi('manga') + volumi('novel')}
            testo="Volumi in tutto"
            uno="Volume in tutto"
          />
        )}
        <Dato a={COLLEZIONI.manga.a} n={volumi('manga')} testo="Volumi manga" uno="Volume manga" />
        <Dato a={COLLEZIONI.novel.a} n={volumi('novel')} testo="Volumi light novel" uno="Volume light novel" />
        <Dato a={COLLEZIONI.funko.a} n={quanti(funko)} testo={COLLEZIONI.funko.nome} />
        <Dato a={COLLEZIONI.lego.a} n={quanti(lego)} testo="Set LEGO" />
      </dl>
      {tipo &&
        (presenti.length > 1 ? (
          <SegmentedControl
            className={stile.scelta}
            aria-label="Quale collezione"
            value={tipo}
            onChange={(v) => setIndirizzo({ di: v }, { replace: true, preventScrollReset: true })}
            data={presenti.map((value) => ({ value, label: COLLEZIONI[value].nome }))}
          />
        ) : (
          <Title order={2} size="h3" mt="xl" mb="sm">
            {COLLEZIONI[tipo].nome}
          </Title>
        ))}
      {r && (
        <>
          <dl className={stile.dati} aria-label={COLLEZIONI[tipo].nome}>
            <Dato a={elenco()} n={r.serie} testo="Serie" />
            <Dato n={r.volumi} testo="Volumi diversi" uno="Volume" />
            <Dato a={elenco({ stato: 'complete' })} n={r.complete} testo="Serie complete" uno="Serie completa" />
            <Dato a="/comprare" n={r.comprare} testo="Volumi da comprare" uno="Volume da comprare" />
          </dl>
          <div className={stile.sezioni}>
            <Barre
              titolo="Serie con più volumi"
              righe={r.top.map(({ id, titolo, copie }) => ({ nome: titolo, n: copie, a: '/serie/' + id }))}
            />
            <Barre titolo="Edizioni speciali ed extra" righe={righe(r.edizioni)} />
            <Barre titolo="Serie per target" righe={righe(r.target, (target) => elenco({ target }))} />
            <Barre titolo="Serie per genere" righe={righe(r.generi, (genere) => elenco({ genere }))} />
            <Barre titolo="Serie per editore" righe={righe(r.editori, (cerca) => elenco({ cerca }))} />
          </div>
        </>
      )}
      {f && (
        <>
          <dl className={stile.dati} aria-label={COLLEZIONI.funko.nome}>
            <Dato a={elenco()} n={f.pezzi} testo="Funko Pop" />
            <Dato n={f.serie} testo="Serie" />
            <Dato n={f.speciali} testo="Edizioni speciali" uno="Edizione speciale" />
            <Dato a="/comprare" n={f.comprare} testo="Funko da comprare" />
          </dl>
          <div className={stile.sezioni}>
            <Barre titolo="Funko per serie" righe={righe(f.gruppi, (gruppo) => elenco({ gruppo }))} />
            <Barre titolo="Edizioni speciali" righe={righe(f.edizioni, (cerca) => elenco({ cerca }))} />
          </div>
        </>
      )}
      {g && (
        <>
          <dl className={stile.dati} aria-label={COLLEZIONI.lego.nome}>
            <Dato a={elenco()} n={g.set} testo="Set LEGO" />
            <Dato n={g.temi} testo="Temi" uno="Tema" />
            <Dato n={g.pezzi} testo="Pezzi in tutto" uno="Pezzo in tutto" />
            <Dato a="/comprare" n={g.comprare} testo="Set da comprare" />
          </dl>
          <div className={stile.sezioni}>
            <Barre
              titolo="Set con più pezzi"
              righe={g.top.map(({ id, nome, pezzi }) => ({ nome, n: pezzi, a: '/oggetto/' + id }))}
            />
            <Barre titolo="Set per tema" righe={righe(g.gruppi, (gruppo) => elenco({ gruppo }))} />
          </div>
        </>
      )}
    </>
  )
}

interface PropsDato {
  n: number
  testo: string
  uno?: string
  a?: string
  className?: string
}

/** `uno` se con 1 la scritta cambia; `a` è la pagina che si apre. */
function Dato({ n, testo, uno = testo, a, className }: PropsDato) {
  const scritta = n === 1 ? uno : testo
  return (
    <div className={className}>
      <dt>{a && n > 0 ? <Link to={a}>{scritta}</Link> : scritta}</dt>
      <dd>{numero(n)}</dd>
    </div>
  )
}

interface Voce {
  nome: string
  n: number
  a?: string
}
const righe = (l: Conto[], a?: (nome: string) => string): Voce[] => l.map(([nome, n]) => ({ nome, n, a: a?.(nome) }))

function Barre({ titolo, righe }: { titolo: string; righe: Voce[] }) {
  if (!righe.length) return null
  const max = Math.max(...righe.map((x) => x.n))
  return (
    <section>
      <Title order={2} size="h4" mb="xs">
        {titolo}
      </Title>
      <ul className={max > 999 ? stile.migliaia : undefined}>
        {righe.map(({ nome, n, a }) => (
          <li key={a ?? nome}>
            <Riga a={a}>
              <span>{nome}</span>
              <span className={stile.binario} aria-hidden="true">
                <i style={{ width: (n / max) * 100 + '%' }} />
              </span>
              <b>{numero(n)}</b>
            </Riga>
          </li>
        ))}
      </ul>
    </section>
  )
}

const Riga = ({ a, children }: { a?: string; children: ReactNode }) =>
  a ? (
    <Link to={a} className={stile.barra}>
      {children}
    </Link>
  ) : (
    <div className={stile.barra}>{children}</div>
  )
