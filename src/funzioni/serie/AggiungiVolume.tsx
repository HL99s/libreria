import { useState, type FormEvent } from 'react'
import { Button, Chip, Group, Input, NumberInput, SegmentedControl, Stack, Text, TextInput } from '@mantine/core'
import { Finestra } from '../../comuni/Finestra'
import { edizioni, etichette, ultimoSegnato } from '../../dominio/serie'
import { daElenco } from '../../dominio/testi'
import { EDIZIONI_COMUNI, REGULAR, type Serie } from '../../dominio/tipi'
import { segnaVolume, vogliVolume } from './azioni'

const ALTRA = 'Altra'

interface Props {
  id: string
  serie: Serie
  /** Il volume di cui aggiungere un'edizione; se manca si sceglie il numero. */
  volume?: number
  chiudi: () => void
}

/** Aggiunge un volume o una sua edizione, alla collezione o tra quelli da comprare. */
export function AggiungiVolume({ id, serie: s, volume, chiudi }: Props) {
  const [numero, setNumero] = useState<number | string>(volume ?? ultimoSegnato(s) + 1)
  const [dove, setDove] = useState('ho')
  const [edizione, setEdizione] = useState(
    () => (volume && EDIZIONI_COMUNI.find((e) => !edizioni(s, volume).includes(e))) || REGULAR,
  )
  const [altra, setAltra] = useState('')
  const n = Number(numero)
  const domanda = volume ? 'Dove la aggiungi?' : 'Dove lo aggiungi?'
  const scelte = edizione === ALTRA ? daElenco(altra) : [edizione]
  const ho = scelte.length > 0 && scelte.every((e) => edizioni(s, n).includes(e))
  const inLista = dove === 'voglio' && scelte.length > 0 && scelte.every((e) => etichette(s.cerca, n).includes(e))

  function aggiungi(e: FormEvent) {
    e.preventDefault()
    if (dove === 'ho') segnaVolume(id, n, scelte)
    else vogliVolume(id, n, scelte)
    chiudi()
  }

  return (
    <Finestra titolo={volume ? `Volume ${volume}: aggiungi un'edizione` : 'Aggiungi un volume'} chiudi={chiudi}>
      <form onSubmit={aggiungi}>
        <Stack>
          {!volume && (
            <NumberInput
              label="Numero del volume"
              min={1}
              max={999}
              allowDecimal={false}
              clampBehavior="strict"
              value={numero}
              onChange={setNumero}
            />
          )}
          <Input.Wrapper label={domanda} labelElement="div">
            <SegmentedControl
              fullWidth
              aria-label={domanda}
              mt={4}
              value={dove}
              onChange={setDove}
              data={[
                { value: 'ho', label: 'Nella collezione' },
                { value: 'voglio', label: 'Da comprare' },
              ]}
            />
          </Input.Wrapper>
          <Input.Wrapper label="Edizione" labelElement="div">
            <Chip.Group value={edizione} onChange={(v) => setEdizione(v as string)}>
              <Group gap="xs" mt={4} role="radiogroup" aria-label="Edizione">
                {[...EDIZIONI_COMUNI, ALTRA].map((e) => (
                  <Chip key={e} value={e} size="md">
                    {e}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
          </Input.Wrapper>
          {edizione === ALTRA && (
            <TextInput
              label="Nome dell'edizione"
              placeholder="es. Variant Natale"
              autoComplete="off"
              value={altra}
              onChange={(e) => setAltra(e.currentTarget.value)}
            />
          )}
          <Text role="status" size="sm" hidden={!ho && !inLista}>
            {ho
              ? volume
                ? 'Hai già questa edizione.'
                : 'Hai già questo volume.'
              : 'Questo volume è già in "Da comprare".'}
          </Text>
          <Button type="submit" disabled={!n || !scelte.length || ho || inLista}>
            {dove === 'ho' ? 'Aggiungi alla collezione' : 'Aggiungi a "Da comprare"'}
          </Button>
        </Stack>
      </form>
    </Finestra>
  )
}
