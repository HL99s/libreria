import { useRef, type MouseEvent } from 'react'
import { Button, Stack, Text, Title } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { Link } from 'react-router'
import { ultimaCollezione, useOggetti, useVoci } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { chiudiMessaggio } from '../../shared/messaggio'
import { COLLEZIONI } from '../../domain/collezioni'
import { daComprare, edizioni, primaDiComprare } from '../../domain/serie'
import { senzaTipo, tipoDi } from '../../domain/tipoSerie'
import { REGULAR, type Serie } from '../../domain/tipi'
import { useDeposito } from '../../services/deposito'
import { segnaComprato } from '../serie/azioni'
import { OggettiDaComprare } from './OggettiDaComprare'
import stile from './PaginaAcquisti.module.css'
import { oggettiComprati, volumiComprati, type Comprato } from './spunte'

/** Un volume comprato resta al suo posto, spuntato, finché non si passa a un'altra sezione: così sotto il dito non ne arriva un altro. */
export function PaginaAcquisti() {
  const voci = useVoci()
  const comprati = useDeposito(volumiComprati)
  const collezione = useDeposito(ultimaCollezione)
  const ultimoTocco = useRef({ chiave: '', quando: 0 })
  const acquisti = voci.map(([id, s]) => ({ id, s, volumi: volumiDi(id, s) })).filter((x) => x.volumi.length)

  const presi = useDeposito(oggettiComprati)
  const oggetti = useOggetti().some(([id, o]) => o.cercato || presi[id])
  const vuota = !acquisti.length && !oggetti

  function volumiDi(id: string, s: Serie) {
    const presi = comprati.filter((c) => c.id === id && edizioni(s, c.n).includes(c.e))
    // comprando un volume più avanti ne risulterebbero saltati altri, che comparirebbero sotto il dito
    const prima = primaDiComprare(
      s,
      presi.map((c) => [c.n, c.e]),
    )
    return daComprare(prima).map(([n, e]) => ({ n, e, preso: presi.find((c) => c.n === n && c.e === e) }))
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
      volumiComprati.set(altri)
    } else volumiComprati.set([...altri, { id, n, e, annulla: segnaComprato(id, n, e) }])
  }

  return (
    <div className={stile.pagina}>
      <Title order={1}>Da comprare</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {vuota
          ? "Non c'è niente da comprare."
          : 'Tocca il numero di un volume comprato, o "Segna come comprato". Se hai sbagliato, tocca di nuovo.'}
      </Text>
      {vuota && (
        <Stack maw={640} align="flex-start">
          <p>
            Per un volume, apri la sua serie, tocca "Aggiungi" e scegli "Da comprare". Per avere qui tutti quelli
            saltati, apri la serie e attiva "Sto completando questa serie".
          </p>
          <p>Per un Funko Pop o un LEGO, scegli "Da comprare" mentre lo aggiungi alla collezione.</p>
          <Button component={Link} to={collezione} variant="default">
            Vai alla collezione
          </Button>
        </Stack>
      )}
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
                    {/* ripete il titolo: si salta con la tastiera e nella lettura dello schermo */}
                    <Link to={'/serie/' + id} className={stile.copertina} tabIndex={-1} aria-hidden="true">
                      <Copertina titolo={s.titolo} file={s.cop} />
                    </Link>
                    <div>
                      <Link to={'/serie/' + id} className={stile.titolo}>
                        {senzaTipo(s.titolo)}
                      </Link>
                      {s.editore && <p className={stile.nota}>{s.editore}</p>}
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
                            {preso && <IconCheck size={11} stroke={3} className={stile.spunta} aria-hidden="true" />}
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
