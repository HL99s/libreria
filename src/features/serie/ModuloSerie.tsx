import { useRef, useState } from 'react'
import { Chip, Group, Input, NativeSelect, TextInput } from '@mantine/core'
import { useNavigate } from 'react-router'
import { CampoCopertina, useSceltaCopertina } from '../../shared/CampoCopertina'
import { tornaAlCampo, ULTIMO_GIORNO } from '../../shared/campo'
import { useVoci } from '../../shared/collezione'
import { SENZA_SPOSTARE } from '../../shared/Finestra'
import { Modulo } from '../../shared/Modulo'
import { usePc } from '../../shared/schermo'
import { GENERI, MASSIMO_GENERI, TARGET } from '../../domain/generi'
import { campiDi, salvaSerie, type CampiSerie } from '../../domain/serie'
import { inOrdine, norm, oggi } from '../../domain/testi'
import { conTipo, senzaTipo, tipoDi, type Tipo } from '../../domain/tipoSerie'
import { testo as inJson } from '../../domain/unione'
import { dati } from '../../services/archivio'
import { cambia, nuovoId } from '../../services/modifiche'
import stile from './ModuloSerie.module.css'

interface Props {
  /** null = serie nuova */
  id: string | null
  titoloProposto?: string
  /** Dove va una serie nuova. */
  tipoProposto?: Tipo
  chiudi: () => void
}

/**
 * Dati di una serie; dopo averne aggiunta una se ne apre la pagina. Volumi ed extra non sono qui: si segnano da quella
 * pagina.
 */
export function ModuloSerie({ id, titoloProposto = '', tipoProposto = 'manga', chiudi }: Props) {
  const vai = useNavigate()
  const voci = useVoci()
  // su iPhone il fuoco all'apertura fa scorrere il modulo e nasconde il nome del campo
  const pc = usePc()
  // la serie com'era all'apertura: al salvataggio si applicano solo le differenze
  const [aperta] = useState(() => (id ? dati.get().serie[id] : undefined))
  const [iniziali] = useState<CampiSerie>(() => {
    const c = campiDi(aperta)
    return aperta ? { ...c, titolo: senzaTipo(c.titolo) } : { ...c, titolo: titoloProposto, aggiunta: oggi() }
  })
  const [campi, setCampi] = useState(iniziali)
  // si decide aggiungendola, dalla collezione aperta: dopo non cambia più
  const tipo: Tipo = aperta ? tipoDi(aperta) : tipoProposto
  const [errore, setErrore] = useState('')
  const campoTitolo = useRef<HTMLInputElement>(null)
  const copertina = useSceltaCopertina(tipo)
  const editori = inOrdine(voci.flatMap(([, s]) => s.editore || []))
  const metti = (c: Partial<CampiSerie>) => setCampi((x) => ({ ...x, ...c }))
  const testo = (nome: 'editore' | 'altri' | 'aggiunta') => ({
    value: campi[nome],
    onChange: (e: { currentTarget: { value: string } }) => metti({ [nome]: e.currentTarget.value }),
    autoComplete: 'off',
  })

  const cambiato = Object.entries(campi).some(([k, v]) => inJson(v) !== inJson(iniziali[k as keyof CampiSerie]))

  function sbagliato(testo: string) {
    setErrore(testo)
    tornaAlCampo(campoTitolo.current)
  }

  async function salva() {
    if (!campi.titolo.trim()) return sbagliato('Scrivi il titolo.')
    const titolo = conTipo(campi.titolo.trim(), tipo, aperta)
    // un doppione arrivato da un altro dispositivo si deve poter correggere: conta solo se cambia il titolo
    const altro = !id || campi.titolo !== iniziali.titolo
    if (altro && voci.some(([k, s]) => k !== id && norm(s.titolo) === norm(titolo)))
      return sbagliato('Questa serie è già nella collezione.')
    const codice = id ?? nuovoId()
    const cop = await copertina.invia(senzaTipo(titolo))
    if (cop === false) return
    const puliti = { altri: campi.altri.trim(), editore: campi.editore.trim() }
    cambia(codice, (s) => salvaSerie(s, { ...campi, ...puliti, titolo, copertina: cop }, aperta))
    chiudi()
    if (!id) void vai('/serie/' + codice)
  }

  return (
    <Modulo
      titolo={id ? 'Modifica serie' : 'Aggiungi serie'}
      nuovo={!id}
      larga
      cambiato={cambiato}
      copertina={copertina}
      salva={salva}
      chiudi={chiudi}
    >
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
                <Chip key={g} value={g} disabled={campi.generi.length >= MASSIMO_GENERI && !campi.generi.includes(g)}>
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
        <TextInput label="Nella collezione dal" type="date" max={ULTIMO_GIORNO} {...testo('aggiunta')} />
      </div>
    </Modulo>
  )
}
