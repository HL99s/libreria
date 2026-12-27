import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Accordion,
  Button,
  Checkbox,
  Group,
  Input,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { Finestra } from '../../comuni/Finestra'
import { useVoci } from '../../comuni/collezione'
import { campiDi, salvaSerie, type CampiSerie } from '../../dominio/serie'
import { norm, oggi } from '../../dominio/testi'
import { conTipo, senzaTipo, tipoDi, type Tipo } from '../../dominio/tipo'
import { dati } from '../../servizi/archivio'
import { inviaCopertina } from '../../servizi/copertine'
import { Errore } from '../../servizi/github'
import { cambia, nuovoId } from '../../servizi/modifiche'
import { CampoCopertina, type Scelta } from './CampoCopertina'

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
  const voci = useVoci()
  // la serie com'era all'apertura: al salvataggio si applicano solo le differenze
  const [aperta] = useState(() => (id ? dati.get().serie[id] : undefined))
  const [campi, setCampi] = useState<CampiSerie>(() => {
    if (!aperta) return vuoti(titoloProposto)
    const c = campiDi(aperta)
    return { ...c, titolo: senzaTipo(c.titolo) }
  })
  const [tipo, setTipo] = useState<Tipo>(() => (aperta ? tipoDi(aperta) : 'manga'))
  const [errore, setErrore] = useState('')
  const [scelta, setScelta] = useState<Scelta>()
  const [guasto, setGuasto] = useState('')
  const [invio, setInvio] = useState(false)
  const [lettura, setLettura] = useState(false)
  // se durante l'invio della copertina la finestra viene chiusa, non si salva più nulla
  const montata = useRef(true)
  useEffect(() => {
    montata.current = true
    return () => void (montata.current = false)
  }, [])
  const editori = [...new Set(voci.flatMap(([, s]) => s.editore || []))].sort()
  const metti = (c: Partial<CampiSerie>) => setCampi((x) => ({ ...x, ...c }))
  const testo = (nome: 'editore' | 'altri' | 'extra' | 'aggiunta' | 'prossima') => ({
    value: campi[nome],
    onChange: (e: { currentTarget: { value: string } }) => metti({ [nome]: e.currentTarget.value }),
    autoComplete: 'off',
  })

  async function salva(e: FormEvent) {
    e.preventDefault()
    if (invio || lettura) return
    if (!campi.titolo.trim()) return setErrore('Scrivi il titolo.')
    const titolo = conTipo(campi.titolo.trim(), tipo, aperta)
    if (voci.some(([k, s]) => k !== id && norm(s.titolo) === norm(titolo))) return setErrore("Questa serie c'è già.")
    const codice = id ?? nuovoId()
    let copertina: string | null | undefined = scelta === null ? null : undefined
    if (scelta) {
      setInvio(true)
      setGuasto('')
      try {
        copertina = await inviaCopertina(codice, scelta.blob)
      } catch (x) {
        setGuasto(
          (x instanceof Errore ? x.message : 'Copertina non inviata') + '. Riprova, oppure chiudi senza salvare.',
        )
      }
      if (!montata.current) return
      setInvio(false)
      if (!copertina) return
    }
    const puliti = { altri: campi.altri.trim(), editore: campi.editore.trim(), extra: campi.extra.trim() }
    cambia(codice, (s) => salvaSerie(s, { ...campi, ...puliti, titolo, copertina }, aperta))
    chiudi()
    if (!id) suCreata?.(codice)
  }

  return (
    <Finestra titolo={id ? 'Modifica serie' : 'Aggiungi serie'} chiudi={chiudi} modulo>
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
          <CampoCopertina
            titolo={campi.titolo}
            serie={aperta}
            scelta={scelta}
            lettura={lettura}
            setLettura={setLettura}
            setScelta={(s) => {
              setScelta(s)
              setGuasto('')
            }}
          />
          <TextInput label="Editore" maxLength={60} list="editori" {...testo('editore')} />
          <datalist id="editori">
            {editori.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
          <NumberInput
            label="Volumi usciti in Italia"
            description="Se non lo sai lascia vuoto."
            min={0}
            max={999}
            // senza, il limite vale solo uscendo dal campo: con Invio si salverebbe qualsiasi numero
            clampBehavior="strict"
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
          <Text role="alert" c="var(--rosso-testo)" hidden={!guasto}>
            {guasto}
          </Text>
          <Group justify="space-between">
            {id ? (
              <Button variant="subtle" color="red" c="var(--rosso-testo)" onClick={suElimina}>
                Elimina serie
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={invio || lettura}>
              {id ? 'Salva' : 'Aggiungi'}
            </Button>
          </Group>
        </Stack>
      </form>
    </Finestra>
  )
}
