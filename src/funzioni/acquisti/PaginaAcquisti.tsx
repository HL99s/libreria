import { Button, Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { useVoci } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { daComprare } from '../../dominio/serie'
import { dataEstesa, oggi } from '../../dominio/testi'
import { senzaTipo } from '../../dominio/tipo'
import { REGULAR } from '../../dominio/tipi'
import { segnaComprato } from '../serie/azioni'
import stile from './PaginaAcquisti.module.css'

/** Volumi da comprare e, sotto, le uscite con una data inserita a mano. */
export function PaginaAcquisti() {
  const voci = useVoci()
  const acquisti = voci.map(([id, s]) => ({ id, s, volumi: daComprare(s) })).filter((x) => x.volumi.length)
  const uscite = voci
    .filter(([, s]) => s.prossima > oggi())
    .toSorted((a, b) => a[1].prossima.localeCompare(b[1].prossima))

  return (
    <>
      <Title order={1}>Da comprare</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {acquisti.length
          ? "Tocca un volume quando l'hai comprato."
          : 'Niente da comprare. Apri una serie e attiva "Sto completando questa serie", oppure scegli un volume e la sua edizione.'}
      </Text>
      {acquisti.length > 0 && (
        <ul className={stile.elenco} aria-label="Da comprare">
          {acquisti.map(({ id, s, volumi }) => (
            <li key={id} className={stile.serie}>
              <div className={stile.copertina}>
                <Copertina titolo={s.titolo} file={s.cop} />
              </div>
              <div>
                <Link to={'/serie/' + id} className={stile.titolo}>
                  {senzaTipo(s.titolo)}
                </Link>
                <div className={stile.volumi}>
                  {volumi.map(([n, e]) => (
                    <Button
                      key={n + '|' + e}
                      variant="default"
                      px="sm"
                      miw={48}
                      aria-label={`Segna comprato: volume ${n} ${e}`}
                      onClick={() => segnaComprato(id, n, e)}
                    >
                      {n + (e === REGULAR ? '' : ' ' + e)}
                    </Button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {uscite.length > 0 && (
        <section aria-labelledby="uscite">
          <Title order={2} id="uscite" mt="xl" mb="sm" size="h3">
            Prossime uscite
          </Title>
          <ul className={stile.uscite}>
            {uscite.map(([id, s]) => (
              <li key={id}>
                <Link to={'/serie/' + id} className={stile.titolo}>
                  {senzaTipo(s.titolo)} {s.usciti + 1}
                </Link>
                <span>{dataEstesa(s.prossima)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
