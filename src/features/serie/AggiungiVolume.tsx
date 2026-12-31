import { useState, type FormEvent } from 'react'
import { Button, Chip, Group, Input, NumberInput, SegmentedControl, Stack, Text, TextInput } from '@mantine/core'
import { Finestra, Fondo } from '../../shared/Finestra'
import { cercate, comeScritta, edizioni, etichette, ultimoSegnato } from '../../domain/serie'
import { daElenco, norm } from '../../domain/testi'
import { EDIZIONI_COMUNI, REGULAR, type Serie } from '../../domain/tipi'
import stile from './AggiungiVolume.module.css'
import { aggiungiExtra, aggiungiVolumi } from './azioni'

const ALTRA = 'Altra'

interface Props {
  id: string
  serie: Serie
  /** Il volume di cui aggiungere un'edizione; se manca si scelgono i numeri. */
  volume?: number
  chiudi: () => void
}

/** Aggiunge dei volumi o un'edizione, alla collezione o tra quelli da comprare, oppure un extra della serie. */
export function AggiungiVolume({ id, serie: s, volume, chiudi }: Props) {
  const [cosa, setCosa] = useState('volume')
  const [extra, setExtra] = useState('')
  const [dal, setDal] = useState<number | string>(volume ?? ultimoSegnato(s) + 1)
  /** `null` finché non lo si cambia: segue il primo. */
  const [al, setAl] = useState<number | string | null>(null)
  const [dove, setDove] = useState<'ho' | 'voglio'>('ho')
  const [edizione, setEdizione] = useState(
    () => (volume && EDIZIONI_COMUNI.find((e) => !edizioni(s, volume).includes(e))) || REGULAR,
  )
  const [altra, setAltra] = useState('')
  const primo = Number(dal)
  const ultimo = Number(al ?? dal)
  const numeri = primo > 0 ? Array.from({ length: Math.max(0, ultimo - primo + 1) }, (_, i) => primo + i) : []
  const scelte = edizione === ALTRA ? daElenco(altra) : [edizione]
  const voci = numeri.flatMap((n) => scelte.map((e): [number, string] => [n, comeScritta(s, n, e)]))
  const mancano = voci.filter(([n, e]) => !edizioni(s, n).includes(e))
  const nuove = dove === 'ho' ? mancano : mancano.filter(([n, e]) => !cercate(s, n).includes(e))
  const quanti = new Set(nuove.map(([n]) => n)).size
  const tanti = numeri.length > 1
  const domanda = volume ? 'Dove la aggiungi?' : tanti ? 'Dove li aggiungi?' : 'Dove lo aggiungi?'
  const piuEdizioni = scelte.length > 1

  function avviso() {
    if (primo > 0 && ultimo > 0 && ultimo < primo) return 'Il secondo numero è più piccolo del primo.'
    if (!voci.length) return ''
    if (!mancano.length)
      return volume
        ? piuEdizioni
          ? 'Hai già queste edizioni.'
          : 'Hai già questa edizione.'
        : tanti
          ? 'Hai già questi volumi.'
          : 'Hai già questo volume.'
    if (!nuove.length)
      return tanti
        ? 'Li hai già, o sono in "Da comprare".'
        : piuEdizioni
          ? 'Ci sono già tutte.'
          : 'È già in "Da comprare".'
    const altri = numeri.length - quanti
    return altri > 1 ? 'Gli altri ci sono già.' : altri ? "L'altro c'è già." : ''
  }

  const extraAperto = cosa === 'extra'
  const nuoviExtra = daElenco(extra)
  const extraDoppi = nuoviExtra.filter((x) => etichette(s.ed, '').some((y) => norm(x) === norm(y)))

  function aggiungi(e: FormEvent) {
    e.preventDefault()
    if (extraAperto) aggiungiExtra(id, nuoviExtra)
    else aggiungiVolumi(id, nuove, dove)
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
                <Group grow>
                  {[
                    { label: 'Dal volume', value: dal, onChange: setDal },
                    { label: 'Al volume', value: al ?? dal, onChange: setAl },
                  ].map((x) => (
                    <NumberInput
                      key={x.label}
                      {...x}
                      min={1}
                      max={999}
                      allowDecimal={false}
                      clampBehavior="strict"
                      // scrivendo si sostituisce il numero proposto, invece di allungarlo
                      selectAllOnFocus
                    />
                  ))}
                </Group>
              )}
              <Input.Wrapper label={domanda} labelElement="div">
                <SegmentedControl
                  fullWidth
                  aria-label={domanda}
                  mt={4}
                  value={dove}
                  onChange={(v) => setDove(v as typeof dove)}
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
                  autoComplete="off"
                  value={altra}
                  onChange={(e) => setAltra(e.currentTarget.value)}
                />
                <Text role="status" size="sm" className={stile.avviso} data-accanto={edizione === ALTRA || undefined}>
                  {avviso()}
                </Text>
              </div>
              <Fondo>
                <Button fullWidth type={extraAperto ? 'button' : 'submit'} disabled={!nuove.length}>
                  {tanti && quanti
                    ? `Aggiungi ${quanti} ${quanti === 1 ? 'volume' : 'volumi'}`
                    : dove === 'ho'
                      ? 'Aggiungi alla collezione'
                      : 'Aggiungi a "Da comprare"'}
                </Button>
              </Fondo>
            </div>
            {!volume && (
              <div className={`${stile.parte} ${extraAperto ? '' : stile.nascosto}`}>
                <TextInput
                  label="Nome dell'extra"
                  description="Ad esempio un fanbook o un box, che non conta come volume. Se sono più di uno, separali con una virgola."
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
