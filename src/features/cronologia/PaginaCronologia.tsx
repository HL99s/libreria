import { Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { useOggetti, useVoci } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { cronologia, type Gruppo, type Quanti } from '../../domain/cronologia'
import { COLLEZIONI } from '../../domain/collezioni'
import type { VoceOggetto } from '../../domain/oggetti'
import { inTesto, maiuscola, quanti } from '../../domain/testi'
import { senzaTipo, tipoDi } from '../../domain/tipoSerie'
import stile from './PaginaCronologia.module.css'

const scrivi = (giorno: string, come: Intl.DateTimeFormatOptions) =>
  new Date(giorno + 'T12:00').toLocaleDateString('it-IT', come)

const inTutto = ({ copie, oggetti }: Quanti) =>
  [
    copie && quanti(copie, 'volume', 'volumi'),
    oggetti.funko && `${oggetti.funko} Funko Pop`,
    oggetti.lego && `${oggetti.lego} LEGO`,
  ]
    .filter(Boolean)
    .join(' · ')

/** I volumi posseduti in ordine di arrivo, dal più recente. */
export function PaginaCronologia() {
  const { mesi, iniziali } = cronologia(useVoci(), useOggetti())
  const inizio = inTutto(iniziali)
  return (
    <div className={stile.pagina}>
      <Title order={1}>Cronologia</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {mesi.length || inizio ? 'Quello che hai, per data di aggiunta.' : 'Qui comparirà quello che aggiungi.'}
      </Text>
      {mesi.map(({ mese, giorni, ...somma }) => (
        <section key={mese} className={stile.mese} aria-labelledby={mese}>
          <div className={stile.testata}>
            <Title order={2} size="h4" id={mese}>
              {maiuscola(scrivi(mese + '-01', { month: 'long', year: 'numeric' }))}
            </Title>
            <span>{inTutto(somma)}</span>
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
      {inizio && (
        <section className={stile.mese} aria-labelledby="iniziale">
          <div className={stile.testata}>
            <Title order={2} size="h4" id="iniziale">
              Collezione iniziale
            </Title>
            <span>{inizio}</span>
          </div>
          <Text c="var(--tenue)">Aggiunti tutti insieme, quando hai creato la collezione.</Text>
        </section>
      )}
    </div>
  )
}

function RigaOggetto({ voce: [id, o] }: { voce: VoceOggetto }) {
  return (
    <li>
      <Link to={'/oggetto/' + id} className={stile.serie}>
        <span className={stile.copertina}>
          <Copertina titolo={o.nome} file={o.cop} quadrata />
        </span>
        <span className={stile.dati}>
          <b>{o.nome}</b>
          <span className={stile.volumi}>
            {[COLLEZIONI[o.tipo].nome, o.numero && 'n. ' + o.numero, o.edizione].filter(Boolean).join(' · ')}
          </span>
        </span>
      </Link>
    </li>
  )
}

function Riga({ id, s, regular, speciali, extra }: Gruppo) {
  const testo = [
    tipoDi(s) === 'novel' && COLLEZIONI.novel.nome, // un manga può avere lo stesso titolo
    regular.length > 0 && `${regular.length === 1 ? 'Volume' : 'Volumi'} ${inTesto(regular)}`,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <li>
      <Link to={'/serie/' + id} className={stile.serie}>
        <span className={stile.copertina}>
          <Copertina titolo={s.titolo} file={s.cop} />
        </span>
        <span className={stile.dati}>
          <b>{senzaTipo(s.titolo)}</b>
          <span className={stile.volumi}>
            {testo && <span>{testo}</span>}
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
