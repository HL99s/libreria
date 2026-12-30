import type { ReactNode } from 'react'
import { Title } from '@mantine/core'
import { useOggetti, useVoci } from '../../comuni/collezione'
import { COLLEZIONI } from '../../dominio/collezioni'
import { posseduto } from '../../dominio/oggetti'
import { riepilogo, type Riga } from '../../dominio/riepilogo'
import { copie } from '../../dominio/serie'
import { tipoDi, type Tipo } from '../../dominio/tipo'
import type { TipoOggetto } from '../../dominio/tipi'
import stile from './PaginaRiepilogo.module.css'

const numero = (n: number) => n.toLocaleString('it-IT')

export function PaginaRiepilogo() {
  const serie = useVoci().map(([, s]) => s)
  const oggetti = useOggetti().map(([, o]) => o)
  const r = riepilogo(serie)
  const volumi = (t: Tipo) => serie.filter((s) => tipoDi(s) === t).reduce((a, s) => a + copie(s), 0)
  const pezzi = (t: TipoOggetto) => oggetti.filter((o) => o.tipo === t && posseduto(o)).length
  return (
    <>
      <Title order={1} mb="lg">
        Riepilogo
      </Title>
      <dl className={`${stile.dati} ${stile.collezioni}`} aria-label="Collezioni">
        <Dato n={volumi('manga')} testo="volumi manga" />
        <Dato n={volumi('novel')} testo="volumi light novel" />
        <Dato n={pezzi('funko')} testo={COLLEZIONI.funko.nome} />
        <Dato n={pezzi('lego')} testo="set LEGO" />
      </dl>
      <Title order={2} size="h3" mt="xl" mb="sm">
        Manga e light novel
      </Title>
      <dl className={stile.dati} aria-label="Manga e light novel">
        <Dato n={r.serie} testo="serie" />
        <Dato n={r.volumi} testo="volumi diversi" />
        <Dato n={r.copie} testo="copie in tutto" />
        <Dato n={r.speciali} testo="edizioni speciali" />
        <Dato n={r.complete} testo="serie complete" />
        <Dato n={r.comprare} testo="volumi da comprare" />
      </dl>
      <div className={stile.sezioni}>
        <Barre titolo="Copie per edizione" righe={r.edizioni} />
        <Barre titolo="Serie per genere" righe={r.generi} />
        <Barre titolo="Serie per target" righe={r.target} />
        <Barre titolo="Serie per editore" righe={r.editori} />
        <Barre titolo="Serie con più volumi" righe={r.top} />
      </div>
    </>
  )
}

function Dato({ n, testo }: { n: number; testo: string }) {
  return (
    <div>
      <dt>{testo}</dt>
      <dd>{numero(n)}</dd>
    </div>
  )
}

function Sezione({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <section>
      <Title order={2} size="h4" mb="sm">
        {titolo}
      </Title>
      <ul className={stile.righe}>{children}</ul>
    </section>
  )
}

function Barre({ titolo, righe }: { titolo: string; righe: Riga[] }) {
  if (!righe.length) return null
  const max = Math.max(...righe.map((x) => x[1]))
  return (
    <Sezione titolo={titolo}>
      {righe.map(([nome, n]) => (
        <li key={nome} className={stile.barra}>
          <span>{nome}</span>
          <b>{numero(n)}</b>
          <span className={stile.binario} aria-hidden="true">
            <i style={{ width: (n / max) * 100 + '%' }} />
          </span>
        </li>
      ))}
    </Sezione>
  )
}
