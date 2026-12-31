import { useRef, useState, type MouseEvent } from 'react'
import { Button, Text, Title } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { Link } from 'react-router'
import { useOggetti, useVoci } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { chiudiMessaggio } from '../../shared/messaggio'
import { COLLEZIONI } from '../../domain/collezioni'
import { daComprare, edizioni } from '../../domain/serie'
import { senzaTipo, tipoDi } from '../../domain/tipoSerie'
import { REGULAR, type Serie } from '../../domain/tipi'
import { segnaComprato } from '../serie/azioni'
import { OggettiDaComprare } from './OggettiDaComprare'
import stile from './PaginaAcquisti.module.css'

interface Comprato {
  id: string
  n: number
  e: string
  annulla: () => void
}

/** Un volume comprato resta al suo posto, spuntato, finché non si lascia la pagina: così sotto il dito non ne arriva un altro. */
export function PaginaAcquisti() {
  const voci = useVoci()
  const [comprati, setComprati] = useState<Comprato[]>([])
  const ultimoTocco = useRef({ chiave: '', quando: 0 })
  const acquisti = voci.map(([id, s]) => ({ id, s, volumi: volumiDi(id, s) })).filter((x) => x.volumi.length)

  const oggetti = useOggetti().some(([, o]) => o.cercato)

  function volumiDi(id: string, s: Serie) {
    const mancano = daComprare(s).map(([n, e]) => ({ n, e, preso: undefined as Comprato | undefined }))
    const presi = comprati
      .filter((c) => c.id === id && edizioni(s, c.n).includes(c.e))
      .filter((c) => !mancano.some((x) => x.n === c.n && x.e === c.e))
      .map((c) => ({ n: c.n, e: c.e, preso: c }))
    return [...mancano, ...presi].sort((a, b) => a.n - b.n || a.e.localeCompare(b.e, 'it'))
  }

  function tocca(ev: MouseEvent, id: string, n: number, e: string, preso?: Comprato) {
    // un doppio tocco vale uno, altrimenti il secondo annullerebbe il primo
    const chiave = [id, n, e].join('|')
    const doppio = ultimoTocco.current.chiave === chiave && ev.timeStamp - ultimoTocco.current.quando < 500
    ultimoTocco.current = { chiave, quando: ev.timeStamp }
    if (doppio) return
    const altri = comprati.filter((c) => c.id !== id || c.n !== n || c.e !== e)
    if (preso) {
      preso.annulla()
      chiudiMessaggio()
      setComprati(altri)
    } else setComprati([...altri, { id, n, e, annulla: segnaComprato(id, n, e) }])
  }

  return (
    <div className={stile.pagina}>
      <Title order={1}>Da comprare</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {acquisti.length || oggetti
          ? 'Quando hai comprato qualcosa, toccalo qui. Se hai sbagliato, toccalo di nuovo.'
          : 'Non c\'è niente da comprare. Apri una serie, tocca "Aggiungi" e scegli "Da comprare", oppure attiva "Sto completando questa serie" per aggiungere quelli saltati. Per Funko e LEGO, scegli "Da comprare" quando li aggiungi.'}
      </Text>
      {(['manga', 'novel'] as const).map((tipo) => {
        const serie = acquisti.filter((x) => tipoDi(x.s) === tipo)
        return (
          serie.length > 0 && (
            <section key={tipo} className={stile.sezione}>
              <Title order={2} size="h4" mb="xs">
                {COLLEZIONI[tipo].nome}
              </Title>
              <ul className={stile.elenco} aria-label={`${COLLEZIONI[tipo].nome} da comprare`}>
                {serie.map(({ id, s, volumi }) => (
                  <li key={id} className={stile.serie}>
                    <div className={stile.copertina}>
                      <Copertina titolo={s.titolo} file={s.cop} />
                    </div>
                    <div>
                      <Link to={'/serie/' + id} className={stile.titolo}>
                        {senzaTipo(s.titolo)}
                      </Link>
                      <div className={stile.volumi}>
                        {volumi.map(({ n, e, preso }) => (
                          <Button
                            key={n + '|' + e}
                            variant={preso ? 'filled' : 'default'}
                            px="sm"
                            className={stile.volume}
                            miw={48}
                            aria-label={`${preso ? 'Comprato, tocca per annullare' : 'Segna come comprato'}: volume ${n} ${e}`}
                            onClick={(ev) => tocca(ev, id, n, e, preso)}
                          >
                            {n + (e === REGULAR ? '' : ' ' + e)}
                            {preso && <IconCheck size={13} stroke={3} className={stile.spunta} aria-hidden="true" />}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        )
      })}
      <OggettiDaComprare tipo="funko" />
      <OggettiDaComprare tipo="lego" />
    </div>
  )
}
