import type { ReactNode } from 'react'
import { Title } from '@mantine/core'
import { useVoci } from '../../comuni/collezione'
import { riepilogo, type Riga } from '../../dominio/riepilogo'
import { dataEstesa, inTesto } from '../../dominio/testi'
import { senzaTipo } from '../../dominio/tipo'
import stile from './PaginaRiepilogo.module.css'

const numero = (n: number) => n.toLocaleString('it-IT')

export function PaginaRiepilogo() {
  const r = riepilogo(useVoci().map(([, s]) => s))
  return (
    <>
      <Title order={1} mb="lg">
        Riepilogo
      </Title>
      <dl className={stile.dati}>
        <Dato n={r.serie} testo="serie" />
        <Dato n={r.volumi} testo="volumi diversi" />
        <Dato n={r.copie} testo="copie in tutto" />
        <Dato n={r.speciali} testo="edizioni speciali" />
        <Dato n={r.complete} testo="serie complete" />
        <Dato n={r.comprare} testo="da comprare" />
      </dl>
      <div className={stile.sezioni}>
        <Barre titolo="Copie per edizione" righe={r.edizioni} />
        <Barre titolo="Serie per editore" righe={r.editori} />
        <Barre titolo="Serie con più volumi" righe={r.top.map(([t, n]) => [senzaTipo(t), n])} />
        {r.recenti.length > 0 && (
          <Sezione titolo="Ultimi aggiunti">
            {r.recenti.map((g) => (
              <li key={g.giorno + g.titolo} className={stile.recente}>
                <b>
                  {senzaTipo(g.titolo)} {inTesto(g.volumi)}
                </b>
                <span>{dataEstesa(g.giorno)}</span>
              </li>
            ))}
          </Sezione>
        )}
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
