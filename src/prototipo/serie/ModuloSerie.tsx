import { useState, type FormEvent } from 'react'
import {
  Accordion,
  Button,
  Checkbox,
  Group,
  Input,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  TextInput,
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { campiDi, elenco, salvaSerie, type CampiSerie } from '../../dominio/serie'
import { norm, oggi } from '../../dominio/testi'
import { conTipo, senzaTipo, tipoDi, type Tipo } from '../comuni/tipo'
import { cambia, useDati } from '../dati'

const vuoti = (titolo: string): CampiSerie => ({
  titolo,
  altri: '',
  editore: '',
  aggiunta: oggi(),
  usciti: 0,
  posseduti: new Set(),
  extra: '',
  prossima: '',
  conclusa: false,
  segui: false,
})

interface Props {
  /** null = serie nuova */
  id: string | null
  titoloProposto?: string
  chiudi: () => void
  suCreata?: (id: string) => void
  suElimina?: () => void
}

/** Dati di una serie. I volumi non sono qui: si segnano dalla pagina della serie. */
export function ModuloSerie({ id, titoloProposto = '', chiudi, suCreata, suElimina }: Props) {
  const dati = useDati()
  const telefono = useMediaQuery('(max-width: 799px)', undefined, { getInitialValueInEffect: false })
  // la serie com'era all'apertura: al salvataggio si applicano solo le differenze
  const [aperta] = useState(() => (id ? dati.serie[id] : undefined))
  const [campi, setCampi] = useState<CampiSerie>(() => {
    if (!aperta) return vuoti(titoloProposto)
    const c = campiDi(aperta)
    return { ...c, titolo: senzaTipo(c.titolo) }
  })
  const [tipo, setTipo] = useState<Tipo>(() => (aperta ? tipoDi(aperta) : 'manga'))
  const [errore, setErrore] = useState('')
  const metti = (c: Partial<CampiSerie>) => setCampi((x) => ({ ...x, ...c }))
  const testo = (nome: 'editore' | 'altri' | 'extra' | 'aggiunta' | 'prossima') => ({
    value: campi[nome],
    onChange: (e: { currentTarget: { value: string } }) => metti({ [nome]: e.currentTarget.value }),
    autoComplete: 'off',
  })

  function salva(e: FormEvent) {
    e.preventDefault()
    if (!campi.titolo.trim()) return setErrore('Scrivi il titolo.')
    const titolo = conTipo(campi.titolo.trim(), tipo)
    if (elenco(dati).some(([k, s]) => k !== id && norm(s.titolo) === norm(titolo)))
      return setErrore("Questa serie c'è già.")
    const codice = id ?? crypto.randomUUID()
    cambia(codice, (s) => salvaSerie(s, { ...campi, titolo }, aperta))
    chiudi()
    if (!id) suCreata?.(codice)
  }

  return (
    <Modal
      opened
      onClose={chiudi}
      fullScreen={telefono}
      title={id ? 'Modifica serie' : 'Aggiungi serie'}
      styles={{ title: { fontWeight: 750, fontSize: 20 } }}
      closeButtonProps={{ 'aria-label': 'Chiudi' }}
    >
      <form onSubmit={salva}>
        <Stack>
          <TextInput
            label="Titolo"
            data-autofocus
            maxLength={120}
            autoComplete="off"
            value={campi.titolo}
            error={errore}
            onChange={(e) => {
              metti({ titolo: e.currentTarget.value })
              setErrore('')
            }}
          />
          <Input.Wrapper label="Tipo" labelElement="div">
            <SegmentedControl
              fullWidth
              aria-label="Tipo"
              value={tipo}
              onChange={setTipo}
              data={[
                { value: 'manga', label: 'Manga' },
                { value: 'novel', label: 'Novel' },
              ]}
            />
          </Input.Wrapper>
          <TextInput label="Editore" maxLength={60} {...testo('editore')} />
          <NumberInput
            label="Volumi usciti in Italia"
            description="Se non lo sai lascia vuoto."
            min={0}
            max={999}
            allowDecimal={false}
            value={campi.usciti || ''}
            onChange={(v) => metti({ usciti: Number(v) || 0 })}
          />
          <Checkbox
            label="La serie è conclusa"
            checked={campi.conclusa}
            onChange={(e) => metti({ conclusa: e.currentTarget.checked })}
          />
          <Accordion variant="contained">
            <Accordion.Item value="altri">
              <Accordion.Control>Altri dettagli</Accordion.Control>
              <Accordion.Panel>
                <Stack>
                  <TextInput
                    label="Altri titoli"
                    description="Servono solo a trovarla con la ricerca."
                    placeholder="es. Attack on Titan"
                    maxLength={200}
                    {...testo('altri')}
                  />
                  <TextInput label="Extra" placeholder="es. Fanbook, Artbook" {...testo('extra')} />
                  <TextInput label="Uscita del prossimo volume" type="date" {...testo('prossima')} />
                  <TextInput label="In libreria dal" type="date" {...testo('aggiunta')} />
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
          <Group justify="space-between">
            {id ? (
              <Button variant="subtle" color="red" c="var(--rosso-testo)" onClick={suElimina}>
                Elimina serie
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit">{id ? 'Salva' : 'Aggiungi'}</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
