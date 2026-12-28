import { Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { useOggetti, useVoci } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { cronologia, type Gruppo } from '../../dominio/cronologia'
import { COLLEZIONI } from '../../dominio/collezioni'
import type { VoceOggetto } from '../../dominio/oggetti'
import { inTesto } from '../../dominio/testi'
import stile from './PaginaCronologia.module.css'

const volumi = (n: number) => `${n.toLocaleString('it-IT')} ${n === 1 ? 'volume' : 'volumi'}`
const scrivi = (giorno: string, come: Intl.DateTimeFormatOptions) =>
  new Date(giorno + 'T12:00').toLocaleDateString('it-IT', come)

/** I volumi posseduti in ordine di arrivo, dal più recente. */
export function PaginaCronologia() {
  const { mesi, iniziali } = cronologia(useVoci(), useOggetti())
  return (
    <div className={stile.pagina}>
      <Title order={1}>Cronologia</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {mesi.length || iniziali ? 'Quello che hai, per data di aggiunta.' : 'Qui comparirà quello che aggiungi.'}
      </Text>
      {mesi.map(({ mese, copie, oggetti, giorni }) => (
        <section key={mese} className={stile.mese} aria-labelledby={mese}>
          <div className={stile.testata}>
            <Title order={2} size="h4" id={mese} className={stile.nome}>
              {scrivi(mese + '-01', { month: 'long', year: 'numeric' })}
            </Title>
            <span>
              {[
                copie && volumi(copie),
                oggetti.funko && `${oggetti.funko} Funko Pop`,
                oggetti.lego && `${oggetti.lego} LEGO`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          {giorni.map(({ giorno, serie, oggetti }) => (
            <div key={giorno} className={stile.giorno}>
              <h3>{scrivi(giorno, { day: 'numeric', month: 'long' })}</h3>
              <ul>
                {serie.map((g) => (
                  <Riga key={g.id} {...g} />
                ))}
                {oggetti.map((v) => (
                  <RigaOggetto key={v[0]} voce={v} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
      {iniziali > 0 && (
        <section className={stile.mese} aria-labelledby="iniziale">
          <div className={stile.testata}>
            <Title order={2} size="h4" id="iniziale">
              Collezione iniziale
            </Title>
            <span>{volumi(iniziali)}</span>
          </div>
          <Text c="var(--tenue)">Aggiunti tutti insieme, quando hai creato la libreria.</Text>
        </section>
      )}
    </div>
  )
}

function RigaOggetto({ voce: [, o] }: { voce: VoceOggetto }) {
  const { a, nome } = COLLEZIONI[o.tipo]
  return (
    <li>
      <Link to={`${a}?${new URLSearchParams({ cerca: o.nome })}`} className={stile.serie}>
        <span className={stile.copertina}>
          <Copertina titolo={o.nome} file={o.cop} quadrata />
        </span>
        <span className={stile.dati}>
          <b>{o.nome}</b>
          <span className={stile.volumi}>
            {[nome, o.numero && 'n. ' + o.numero, o.variante].filter(Boolean).join(' · ')}
          </span>
        </span>
      </Link>
    </li>
  )
}

function Riga({ id, s, regular, speciali, extra }: Gruppo) {
  return (
    <li>
      <Link to={'/serie/' + id} className={stile.serie}>
        <span className={stile.copertina}>
          <Copertina titolo={s.titolo} file={s.cop} />
        </span>
        <span className={stile.dati}>
          <b>{s.titolo}</b>
          <span className={stile.volumi}>
            {regular.length > 0 && (
              <span>
                {regular.length === 1 ? 'Volume' : 'Volumi'} {inTesto(regular)}
              </span>
            )}
            {speciali.map(([n, e]) => (
              <span key={n + '|' + e} className={stile.speciale}>
                {n} {e}
              </span>
            ))}
            {extra.map((e) => (
              <span key={e} className={stile.extra}>
                {e}
              </span>
            ))}
          </span>
        </span>
      </Link>
    </li>
  )
}
