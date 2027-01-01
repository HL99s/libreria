import { Button, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { ultimaCollezione, useOggetti, useVoci } from '../../shared/collezione'
import { chiudiMessaggio } from '../../shared/messaggio'
import { daComprare, edizioni, primaDiComprare } from '../../domain/serie'
import { senzaTipo, TIPI, tipoDi } from '../../domain/tipoSerie'
import { REGULAR, type Serie } from '../../domain/tipi'
import { useDeposito } from '../../services/deposito'
import { segnaComprato } from '../serie/azioni'
import { OggettiDaComprare } from './OggettiDaComprare'
import stile from './PaginaAcquisti.module.css'
import { Elenco, PulsanteComprato, Riga } from './Riga'
import { oggettiComprati, volumiComprati, type Comprato } from './spunte'

/** Un volume comprato resta al suo posto, spuntato, finché non si passa a un'altra sezione: così sotto il dito non ne arriva un altro. */
export function PaginaAcquisti() {
  const voci = useVoci()
  const comprati = useDeposito(volumiComprati)
  const collezione = useDeposito(ultimaCollezione)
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

  function tocca(id: string, n: number, e: string, preso?: Comprato) {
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
      {TIPI.map((tipo) => {
        const serie = acquisti.filter((x) => tipoDi(x.s) === tipo)
        return (
          serie.length > 0 && (
            <Elenco key={tipo} collezione={tipo}>
              {serie.map(({ id, s, volumi }) => (
                <Riga key={id} a={'/serie/' + id} titolo={senzaTipo(s.titolo)} file={s.cop} nota={s.editore}>
                  <div className={stile.volumi}>
                    {volumi.map(({ n, e, preso }) => (
                      <PulsanteComprato
                        key={n + '|' + e}
                        className={stile.volume}
                        miw={48}
                        preso={!!preso}
                        cosa={`volume ${n} ${e}`}
                        tocca={() => tocca(id, n, e, preso)}
                      >
                        {n + (e === REGULAR ? '' : ' ' + e)}
                      </PulsanteComprato>
                    ))}
                  </div>
                </Riga>
              ))}
            </Elenco>
          )
        )
      })}
      <OggettiDaComprare tipo="funko" />
      <OggettiDaComprare tipo="lego" />
    </div>
  )
}
