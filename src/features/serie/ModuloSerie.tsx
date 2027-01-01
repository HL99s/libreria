import { useRef, useState, type FormEvent } from 'react'
import { Button, Chip, Group, Input, NativeSelect, Stack, Text, TextInput } from '@mantine/core'
import { CampoCopertina, useSceltaCopertina } from '../../shared/CampoCopertina'
import { Conferma } from '../../shared/Conferma'
import { tornaAlCampo, useAvvisaUscita } from '../../shared/campo'
import { Finestra, Fondo, SENZA_SPOSTARE } from '../../shared/Finestra'
import { useVoci } from '../../shared/collezione'
import { usePc } from '../../shared/schermo'
import { GENERI, inOrdine, MASSIMO_GENERI, TARGET } from '../../domain/generi'
import { campiDi, copie, etichette, salvaSerie, type CampiSerie } from '../../domain/serie'
import { alNumero, norm, oggi } from '../../domain/testi'
import { conTipo, senzaTipo, tipoDi, type Tipo } from '../../domain/tipoSerie'
import { testo as inJson } from '../../domain/unione'
import { dati } from '../../services/archivio'
import { cambia, nuovoId } from '../../services/modifiche'
import stile from './ModuloSerie.module.css'

const vuoti = (titolo: string): CampiSerie => ({
  titolo,
  altri: '',
  editore: '',
  target: '',
  generi: [],
  aggiunta: oggi(),
  posseduti: new Set(),
  conclusa: false,
  segui: false,
})

interface Props {
  /** null = serie nuova */
  id: string | null
  titoloProposto?: string
  /** Dove va una serie nuova. */
  tipoProposto?: Tipo
  chiudi: () => void
  suCreata?: (id: string) => void
  suElimina?: () => void
}

/** Dati di una serie. Volumi ed extra non sono qui: si segnano dalla pagina della serie. */
export function ModuloSerie({ id, titoloProposto = '', tipoProposto = 'manga', chiudi, suCreata, suElimina }: Props) {
  const voci = useVoci()
  // su iPhone il fuoco all'apertura fa scorrere il modulo e nasconde il nome del campo
  const pc = usePc()
  // la serie com'era all'apertura: al salvataggio si applicano solo le differenze
  const [aperta] = useState(() => (id ? dati.get().serie[id] : undefined))
  const [iniziali] = useState<CampiSerie>(() => {
    if (!aperta) return vuoti(titoloProposto)
    const c = campiDi(aperta)
    return { ...c, titolo: senzaTipo(c.titolo) }
  })
  const [campi, setCampi] = useState(iniziali)
  // si decide aggiungendola, dalla collezione aperta: dopo non cambia più
  const tipo: Tipo = aperta ? tipoDi(aperta) : tipoProposto
  const [errore, setErrore] = useState('')
  const campoTitolo = useRef<HTMLInputElement>(null)
  const copertina = useSceltaCopertina()
  const [uscita, setUscita] = useState(false)
  const [elimina, setElimina] = useState(false)
  const editori = [...new Set(voci.flatMap(([, s]) => s.editore || []))].sort()
  const metti = (c: Partial<CampiSerie>) => setCampi((x) => ({ ...x, ...c }))
  const testo = (nome: 'editore' | 'altri' | 'aggiunta') => ({
    value: campi[nome],
    onChange: (e: { currentTarget: { value: string } }) => metti({ [nome]: e.currentTarget.value }),
    autoComplete: 'off',
  })

  const cambiato =
    copertina.cambiata || Object.entries(campi).some(([k, v]) => inJson(v) !== inJson(iniziali[k as keyof CampiSerie]))
  useAvvisaUscita(cambiato)
  const esci = () => (cambiato ? setUscita(true) : chiudi())

  // com'è adesso, non all'apertura: possono essere arrivati altri volumi
  const attuale = id ? dati.get().serie[id] : undefined
  const volumi = attuale ? copie(attuale) : 0
  const extra = etichette(attuale?.ed, '').length
  const piena = volumi > 0 || extra > 0
  /** "i 9 volumi", ma "gli 8" e "gli 11". */
  const articolo = alNumero(volumi).startsWith("all'") ? 'gli' : 'i'

  function sbagliato(testo: string) {
    setErrore(testo)
    tornaAlCampo(campoTitolo.current)
  }

  async function salva(e: FormEvent) {
    e.preventDefault()
    if (copertina.occupata) return
    if (!campi.titolo.trim()) return sbagliato('Scrivi il titolo.')
    const titolo = conTipo(campi.titolo.trim(), tipo, aperta)
    if (voci.some(([k, s]) => k !== id && norm(s.titolo) === norm(titolo)))
      return sbagliato('Questa serie è già nella collezione.')
    const codice = id ?? nuovoId()
    const cop = await copertina.invia(tipo, senzaTipo(titolo))
    if (cop === false) return
    const puliti = { altri: campi.altri.trim(), editore: campi.editore.trim() }
    cambia(codice, (s) => salvaSerie(s, { ...campi, ...puliti, titolo, copertina: cop }, aperta))
    chiudi()
    if (!id) suCreata?.(codice)
  }

  return (
    <Finestra titolo={id ? 'Modifica serie' : 'Aggiungi serie'} chiudi={esci} modulo larga coperta={uscita || elimina}>
      <form onSubmit={salva}>
        <Stack>
          <div className={stile.campi}>
            <TextInput
              ref={campoTitolo}
              label="Titolo"
              data-autofocus={pc || undefined}
              maxLength={120}
              autoComplete="off"
              value={campi.titolo}
              error={errore}
              classNames={SENZA_SPOSTARE}
              onChange={(e) => {
                metti({ titolo: e.currentTarget.value })
                setErrore('')
              }}
            />
            <CampoCopertina titolo={campi.titolo} file={aperta?.cop} originale={aperta?.copOr} copertina={copertina} />
            <TextInput label="Editore" maxLength={60} list="editori" {...testo('editore')} />
            <datalist id="editori">
              {editori.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <NativeSelect
              label="Target"
              data={[{ value: '', label: 'Non indicato' }, ...TARGET]}
              value={campi.target}
              onChange={(e) => metti({ target: e.currentTarget.value })}
            />
            <Input.Wrapper
              className={stile.generi}
              label="Generi"
              labelElement="div"
              description={`Al massimo ${MASSIMO_GENERI}.`}
            >
              <Chip.Group multiple value={campi.generi} onChange={(v) => metti({ generi: inOrdine(v) })}>
                <Group gap="xs" mt="xs" role="group" aria-label="Generi">
                  {/* anche quelli fuori dall'elenco, altrimenti non si potrebbero togliere */}
                  {inOrdine([...GENERI, ...iniziali.generi]).map((g) => (
                    <Chip
                      key={g}
                      value={g}
                      disabled={campi.generi.length >= MASSIMO_GENERI && !campi.generi.includes(g)}
                    >
                      {g}
                    </Chip>
                  ))}
                </Group>
              </Chip.Group>
            </Input.Wrapper>
            <TextInput
              label="Altri titoli"
              description="Servono solo a trovarla con la ricerca."
              maxLength={200}
              {...testo('altri')}
            />
            <TextInput label="Nella collezione dal" type="date" {...testo('aggiunta')} />
          </div>
          <Fondo>
            <Text role="alert" mb="xs" c="var(--rosso-testo)" hidden={!copertina.guasto}>
              {copertina.guasto}
            </Text>
            <Group justify="space-between">
              {id ? (
                <Button
                  variant="subtle"
                  color="red"
                  c="var(--rosso-testo)"
                  ml={-12}
                  px={12}
                  onClick={() => (piena ? setElimina(true) : suElimina?.())}
                >
                  Elimina serie
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" loading={copertina.occupata}>
                {id ? 'Salva' : 'Aggiungi'}
              </Button>
            </Group>
          </Fondo>
        </Stack>
      </form>
      {elimina && (
        <Conferma
          titolo="Eliminare la serie?"
          no="Annulla"
          si="Elimina"
          perde
          chiudi={() => setElimina(false)}
          conferma={() => suElimina?.()}
        >
          {volumi === 0
            ? `Elimini anche ${extra === 1 ? "l'extra" : 'gli extra'} che contiene.`
            : volumi === 1
              ? 'Elimini anche il volume che contiene.'
              : `Elimini anche ${articolo} ${volumi} volumi che contiene.`}
        </Conferma>
      )}
      {uscita && (
        <Conferma
          titolo="Modifiche non salvate"
          no="Continua a modificare"
          si="Esci senza salvare"
          perde
          chiudi={() => setUscita(false)}
          conferma={chiudi}
        >
          Se esci ora perdi quello che hai cambiato.
        </Conferma>
      )}
    </Finestra>
  )
}
