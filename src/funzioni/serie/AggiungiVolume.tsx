import { useState, type FormEvent } from 'react'
import { Button, Chip, Input, NumberInput, SegmentedControl, Stack, Text, TextInput } from '@mantine/core'
import { Finestra, Fondo } from '../../comuni/Finestra'
import { comeScritta, edizioni, etichette, ultimoSegnato } from '../../dominio/serie'
import { daElenco, norm } from '../../dominio/testi'
import { EDIZIONI_COMUNI, REGULAR, type Serie } from '../../dominio/tipi'
import stile from './AggiungiVolume.module.css'
import { aggiungiExtra, segnaVolume, vogliVolume } from './azioni'

const ALTRA = 'Altra'

interface Props {
  id: string
  serie: Serie
  /** Il volume di cui aggiungere un'edizione; se manca si sceglie il numero. */
  volume?: number
  chiudi: () => void
}

/** Aggiunge un volume o una sua edizione, alla collezione o tra quelli da comprare, oppure un extra della serie. */
export function AggiungiVolume({ id, serie: s, volume, chiudi }: Props) {
  const [cosa, setCosa] = useState('volume')
  const [extra, setExtra] = useState('')
  const [numero, setNumero] = useState<number | string>(volume ?? ultimoSegnato(s) + 1)
  const [dove, setDove] = useState('ho')
  const [edizione, setEdizione] = useState(
    () => (volume && EDIZIONI_COMUNI.find((e) => !edizioni(s, volume).includes(e))) || REGULAR,
  )
  const [altra, setAltra] = useState('')
  const n = Number(numero)
  const domanda = volume ? 'Dove la aggiungi?' : 'Dove lo aggiungi?'
  const scelte = edizione === ALTRA ? daElenco(altra).map((e) => comeScritta(s, n, e)) : [edizione]
  const ho = scelte.length > 0 && scelte.every((e) => edizioni(s, n).includes(e))
  const inLista = dove === 'voglio' && scelte.length > 0 && scelte.every((e) => etichette(s.cerca, n).includes(e))

  const extraAperto = cosa === 'extra'
  const nuoviExtra = daElenco(extra)
  const extraDoppi = nuoviExtra.filter((x) => etichette(s.ed, '').some((y) => norm(x) === norm(y)))

  function aggiungi(e: FormEvent) {
    e.preventDefault()
    if (extraAperto) aggiungiExtra(id, nuoviExtra)
    else if (dove === 'ho') segnaVolume(id, n, scelte)
    else vogliVolume(id, n, scelte)
    chiudi()
  }

  return (
    <Finestra titolo={volume ? `Volume ${volume}: aggiungi un'edizione` : 'Aggiungi alla serie'} chiudi={chiudi}>
      <form onSubmit={aggiungi}>
        <Stack>
          {!volume && (
            <SegmentedControl
              fullWidth
              aria-label="Cosa aggiungi?"
              value={cosa}
              onChange={setCosa}
              data={[
                { value: 'volume', label: 'Volume' },
                { value: 'extra', label: 'Extra' },
              ]}
            />
          )}
          <div className={stile.strati}>
            <div className={`${stile.parte} ${extraAperto ? stile.nascosto : ''}`}>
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
                  <div className={stile.scelte} role="radiogroup" aria-label="Edizione">
                    {[...EDIZIONI_COMUNI, ALTRA].map((e) => (
                      <Chip key={e} value={e} size="md" classNames={{ label: stile.scelta }}>
                        {e}
                      </Chip>
                    ))}
                  </div>
                </Chip.Group>
              </Input.Wrapper>
              <div className={stile.strati}>
                <TextInput
                  className={edizione === ALTRA ? undefined : stile.nascosto}
                  label="Nome dell'edizione"
                  placeholder="es. Variant Natale"
                  autoComplete="off"
                  value={altra}
                  onChange={(e) => setAltra(e.currentTarget.value)}
                />
                <Text role="status" size="sm" className={stile.avviso} data-accanto={edizione === ALTRA || undefined}>
                  {ho
                    ? volume
                      ? 'Hai già questa edizione.'
                      : 'Hai già questo volume.'
                    : inLista
                      ? 'È già in "Da comprare".'
                      : ''}
                </Text>
              </div>
              <Fondo>
                <Button
                  fullWidth
                  type={extraAperto ? 'button' : 'submit'}
                  disabled={!n || !scelte.length || ho || inLista}
                >
                  {dove === 'ho' ? 'Aggiungi alla collezione' : 'Aggiungi a "Da comprare"'}
                </Button>
              </Fondo>
            </div>
            {!volume && (
              <div className={`${stile.parte} ${extraAperto ? '' : stile.nascosto}`}>
                <TextInput
                  label="Nome dell'extra"
                  description="Ciò che non è un volume numerato. Più di uno: separali con una virgola."
                  placeholder="es. Fanbook, Artbook"
                  autoComplete="off"
                  value={extra}
                  error={extraDoppi.length > 0 && `Hai già: ${extraDoppi.join(', ')}.`}
                  onChange={(e) => setExtra(e.currentTarget.value)}
                />
                <Fondo>
                  <Button
                    fullWidth
                    type={extraAperto ? 'submit' : 'button'}
                    disabled={!nuoviExtra.length || extraDoppi.length > 0}
                  >
                    Aggiungi agli extra
                  </Button>
                </Fondo>
              </div>
            )}
          </div>
        </Stack>
      </form>
    </Finestra>
  )
}
