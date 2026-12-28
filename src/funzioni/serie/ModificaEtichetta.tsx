import { useState, type FormEvent } from 'react'
import { Button, Group, Stack, Text, TextInput } from '@mantine/core'
import { Finestra } from '../../comuni/Finestra'
import { comeScritta, edizioni, etichette } from '../../dominio/serie'
import { daElenco, norm } from '../../dominio/testi'
import type { Serie } from '../../dominio/tipi'
import { rinominaEtichetta, togliExtra } from './azioni'

interface Props {
  id: string
  serie: Serie
  /** Il volume dell'edizione; '' = è un extra della serie. */
  n: number | ''
  nome: string
  chiudi: () => void
}

/** Cambia nome a un'edizione speciale o a un extra. Un extra si può anche togliere. */
export function ModificaEtichetta({ id, serie: s, n, nome, chiudi }: Props) {
  const [testo, setTesto] = useState(nome)
  const nomi = daElenco(testo)
  const altre = (n ? edizioni(s, n) : etichette(s.ed, '')).filter((e) => e !== nome)
  const doppia = nomi.length === 1 && altre.some((e) => norm(e) === norm(nomi[0]))
  const errore =
    nomi.length > 1
      ? 'Scrivi un nome solo, senza virgole.'
      : doppia
        ? `Hai già ${n ? 'questa edizione' : 'questo extra'}.`
        : ''

  function salva(e: FormEvent) {
    e.preventDefault()
    rinominaEtichetta(id, n, nome, n ? comeScritta(s, n, nomi[0], nome) : nomi[0])
    chiudi()
  }

  return (
    <Finestra titolo={n ? `Volume ${n}: modifica l'edizione` : "Modifica l'extra"} chiudi={chiudi}>
      <form onSubmit={salva}>
        <Stack>
          <TextInput
            label={n ? "Nome dell'edizione" : "Nome dell'extra"}
            autoComplete="off"
            maxLength={80}
            data-autofocus
            value={testo}
            error={!!errore}
            onChange={(e) => setTesto(e.currentTarget.value)}
          />
          {/* la riga c'è sempre: se comparisse con l'errore la finestra cambierebbe misura */}
          <Text role="status" size="sm" c="var(--rosso-testo)" mt={-8} mih="1.5em">
            {errore}
          </Text>
          <Group justify="space-between">
            {/* un'edizione si toglie dall'elenco del suo volume */}
            {n ? (
              <span />
            ) : (
              <Button
                variant="subtle"
                color="red"
                c="var(--rosso-testo)"
                onClick={() => {
                  togliExtra(id, nome)
                  chiudi()
                }}
              >
                Togli dalla collezione
              </Button>
            )}
            <Button type="submit" disabled={nomi.length !== 1 || doppia}>
              Salva
            </Button>
          </Group>
        </Stack>
      </form>
    </Finestra>
  )
}
