import { Button, Text, Title } from '@mantine/core'
import { Link } from 'react-router'
import { useVoci } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { daComprare } from '../../dominio/serie'
import { REGULAR } from '../../dominio/tipi'
import { segnaComprato } from '../serie/azioni'
import stile from './PaginaAcquisti.module.css'

export function PaginaAcquisti() {
  const voci = useVoci()
  const acquisti = voci.map(([id, s]) => ({ id, s, volumi: daComprare(s) })).filter((x) => x.volumi.length)

  return (
    <>
      <Title order={1}>Da comprare</Title>
      <Text mt={4} mb="lg" c="var(--tenue)">
        {acquisti.length
          ? "Tocca un volume quando l'hai comprato."
          : 'Non c\'è niente da comprare. Apri una serie e scegli i volumi che vuoi, oppure attiva "Sto completando questa serie" per aggiungere quelli saltati.'}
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
                  {s.titolo}
                </Link>
                <div className={stile.volumi}>
                  {volumi.map(([n, e]) => (
                    <Button
                      key={n + '|' + e}
                      variant="default"
                      px="sm"
                      miw={48}
                      aria-label={`Segna come comprato: volume ${n} ${e}`}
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
    </>
  )
}
