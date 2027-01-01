import type { ReactNode } from 'react'
import { Button, Stack, Text, Title } from '@mantine/core'
import { IconPencil, IconPlus } from '@tabler/icons-react'
import { Finestra } from '../../shared/Finestra'
import { aggiuntoIl, cercate, daComprare, edizioni, nonVoglia } from '../../domain/serie'
import { conGiorno, giorno, maiuscola } from '../../domain/testi'
import { REGULAR, type Serie } from '../../domain/tipi'
import { nonVogliVolume, segnaVolume, togliVolume } from './azioni'
import stile from './SchedaVolume.module.css'

interface Props {
  id: string
  serie: Serie
  n: number
  chiudi: () => void
  /** Apre la finestra per aggiungere un'altra edizione di questo volume. */
  aggiungi: () => void
  /** Apre la finestra per cambiare nome a un'edizione speciale. */
  modifica: (nome: string) => void
}

/** Le edizioni di un volume. Ogni azione chiude la finestra, così si vede il messaggio con "Annulla". */
export function SchedaVolume({ id, serie: s, n, chiudi, aggiungi, modifica }: Props) {
  const ho = edizioni(s, n)
  // anche un volume saltato, se si sta completando la serie
  const voluti = (x: Serie) => daComprare(x).flatMap(([k, e]) => (k === n ? e : []))
  const voglio = voluti(s)
  // un volume saltato resterebbe nell'elenco anche togliendolo
  const daTogliere = cercate(s, n).filter((e) => !voluti(nonVoglia(s, n, e)).includes(e))
  const quando = aggiuntoIl(s, n)
  const fai = (azione: () => void) => () => {
    azione()
    chiudi()
  }

  return (
    <Finestra titolo={`Volume ${n}`} chiudi={chiudi}>
      <Stack gap="lg">
        {ho.length > 0 && (
          <Elenco titolo="Nella collezione" nota={quando ? maiuscola(conGiorno('dal', giorno(quando))) : ''}>
            {ho.map((e) => (
              <li key={e}>
                <span>{e}</span>
                {e !== REGULAR && (
                  <Button variant="default" px="sm" aria-label={`Cambia nome a ${e}`} onClick={() => modifica(e)}>
                    <IconPencil size={18} aria-hidden="true" />
                  </Button>
                )}
                <Button
                  variant="default"
                  c="var(--rosso-testo)"
                  aria-label={`Togli ${e} dalla collezione`}
                  onClick={fai(() => togliVolume(id, n, e))}
                >
                  Togli
                </Button>
              </li>
            ))}
          </Elenco>
        )}
        {voglio.length > 0 && (
          <Elenco titolo="Da comprare" nota={daTogliere.length ? '' : 'È qui perché stai completando la serie.'}>
            {voglio.map((e) => (
              <li key={e}>
                <span>{e}</span>
                <Button aria-label={`Segna come comprato: ${e}`} onClick={fai(() => segnaVolume(id, n, e))}>
                  Comprato
                </Button>
                {daTogliere.includes(e) && (
                  <Button
                    variant="default"
                    c="var(--rosso-testo)"
                    aria-label={`Togli ${e} da quelli da comprare`}
                    onClick={fai(() => nonVogliVolume(id, n, e))}
                  >
                    Togli
                  </Button>
                )}
              </li>
            ))}
          </Elenco>
        )}
        <Button variant="default" leftSection={<IconPlus size={18} aria-hidden="true" />} onClick={aggiungi}>
          Aggiungi un'altra edizione
        </Button>
      </Stack>
    </Finestra>
  )
}

function Elenco({ titolo, nota, children }: { titolo: string; nota?: string; children: ReactNode }) {
  return (
    <section>
      <Title order={3} size="h5">
        {titolo}
      </Title>
      {nota && (
        <Text size="sm" c="var(--tenue)">
          {nota}
        </Text>
      )}
      <ul className={stile.edizioni} aria-label={titolo}>
        {children}
      </ul>
    </section>
  )
}
