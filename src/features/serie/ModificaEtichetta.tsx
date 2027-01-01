import { useState, type FormEvent } from 'react'
import { Button, Group, Stack, Text, TextInput } from '@mantine/core'
import { Finestra } from '../../shared/Finestra'
import { comeScritta, edizioni, etichette } from '../../domain/serie'
import { daElenco, daNome, norm } from '../../domain/testi'
import type { Serie } from '../../domain/tipi'
import { rinominaEtichetta, togliExtra, togliVolume } from './azioni'

interface Props {
  id: string
  serie: Serie
  /** Il volume dell'edizione; '' = è un extra della serie. */
  n: number | ''
  nome: string
  chiudi: () => void
}

/** Cambia nome a un'edizione speciale o a un extra, o lo toglie. */
export function ModificaEtichetta({ id, serie: s, n, nome, chiudi }: Props) {
  const [testo, setTesto] = useState(nome)
  // il nome di un extra può contenere virgole, quello di un'edizione no
  const nomi = n ? daElenco(testo) : [daNome(testo)].filter(Boolean)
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
            <Button
              variant="subtle"
              color="red"
              c="var(--rosso-testo)"
              ml={-12}
              px={12}
              onClick={() => {
                if (n) togliVolume(id, n, nome)
                else togliExtra(id, nome)
                chiudi()
              }}
            >
              Togli dalla collezione
            </Button>
            <Button type="submit" disabled={nomi.length !== 1 || doppia}>
              Salva
            </Button>
          </Group>
        </Stack>
      </form>
    </Finestra>
  )
}
