import { useRef, useState, type FormEvent } from 'react'
import { Button, Group, Input, SegmentedControl, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { tornaAlCampo, useAvvisaUscita } from '../../shared/campo'
import { CampoCopertina, useSceltaCopertina } from '../../shared/CampoCopertina'
import { useOggetti } from '../../shared/collezione'
import { Conferma } from '../../shared/Conferma'
import { Finestra, Fondo, SENZA_SPOSTARE } from '../../shared/Finestra'
import { usePc } from '../../shared/schermo'
import { campiOggetto, gruppi, PAROLE, salvaOggetto, uguale, type CampiOggetto } from '../../domain/oggetti'
import { norm, oggi } from '../../domain/testi'
import type { TipoOggetto } from '../../domain/tipi'
import { dati } from '../../services/archivio'
import { nuovoId } from '../../services/modifiche'
import { cambiaOggetto } from './azioni'
import stile from './PaginaOggetto.module.css'

interface Props {
  /** null = nuovo */
  id: string | null
  tipo: TipoOggetto
  chiudi: () => void
  suCreato?: (id: string) => void
  suElimina?: () => void
}

/** Dati di un Funko Pop o di un set LEGO, nuovo o da cambiare. */
export function ModuloOggetto({ id, tipo, chiudi, suCreato, suElimina }: Props) {
  const parole = PAROLE[tipo]
  const voci = useOggetti(tipo)
  // su iPhone il fuoco all'apertura fa scorrere il modulo e nasconde il nome del campo
  const pc = usePc()
  // com'era all'apertura: al salvataggio si applicano solo le differenze
  const [aperto] = useState(() => (id ? dati.get().oggetti?.[id] : undefined))
  const [iniziali] = useState<CampiOggetto>(() => ({ ...campiOggetto(aperto), ...(!aperto && { aggiunta: oggi() }) }))
  const [campi, setCampi] = useState(iniziali)
  const [errore, setErrore] = useState('')
  const campoNome = useRef<HTMLInputElement>(null)
  const [uscita, setUscita] = useState(false)
  const copertina = useSceltaCopertina()

  const metti = (c: Partial<CampiOggetto>) => {
    setCampi((x) => ({ ...x, ...c }))
    setErrore('')
  }
  const testo = (nome: Exclude<keyof CampiOggetto, 'cercato'>) => ({
    value: campi[nome],
    onChange: (e: { currentTarget: { value: string } }) => metti({ [nome]: e.currentTarget.value }),
    autoComplete: 'off',
  })
  const cambiato = copertina.cambiata || Object.entries(campi).some(([k, v]) => v !== iniziali[k as keyof CampiOggetto])

  useAvvisaUscita(cambiato)

  function sbagliato(testo: string) {
    setErrore(testo)
    tornaAlCampo(campoNome.current)
  }

  async function salva(e: FormEvent) {
    e.preventDefault()
    if (copertina.occupata) return
    const puliti = { ...campi, nome: campi.nome.trim(), numero: campi.numero.replace(/^\s*#\s*/, '').trim() }
    if (!puliti.nome) return sbagliato('Scrivi il nome.')
    // un doppione arrivato da un altro dispositivo si deve poter correggere: conta solo se cambia che pezzo è
    const altro = !id || (['nome', 'numero', 'edizione'] as const).some((k) => campi[k] !== iniziali[k])
    const gia =
      altro &&
      uguale(
        voci.filter(([k]) => k !== id),
        { ...puliti, tipo, edizione: puliti.edizione.trim() },
      )
    if (gia) {
      const { nome, cercato } = gia[1]
      const come = norm(nome) === norm(puliti.nome) ? '' : `: ${nome}`
      return sbagliato(`È già ${cercato ? 'tra quelli da comprare' : 'nella collezione'}${come}.`)
    }
    const codice = id ?? nuovoId()
    const cop = await copertina.invia(tipo, puliti.nome + ' ' + puliti.numero)
    if (cop === false) return
    // ciò che è da comprare non è ancora entrato
    if (puliti.cercato) puliti.aggiunta = ''
    cambiaOggetto(codice, (o) => salvaOggetto(o, tipo, puliti, cop, aperto))
    chiudi()
    if (!id) suCreato?.(codice)
  }

  return (
    <Finestra
      titolo={id ? parole.modifica : parole.aggiungi}
      chiudi={() => (cambiato ? setUscita(true) : chiudi())}
      modulo
      coperta={uscita}
    >
      <form onSubmit={salva}>
        <Stack>
          <TextInput
            ref={campoNome}
            label="Nome"
            data-autofocus={(pc && !id) || undefined}
            maxLength={120}
            error={errore}
            classNames={SENZA_SPOSTARE}
            {...testo('nome')}
          />
          <div className={stile.coppia} data-tipo={tipo}>
            <TextInput label="Numero" maxLength={20} inputMode="numeric" {...testo('numero')} />
            {tipo === 'lego' ? (
              <TextInput
                label="Pezzi"
                inputMode="numeric"
                value={campi.pezzi}
                autoComplete="off"
                onChange={(e) => metti({ pezzi: e.currentTarget.value.replace(/\D/g, '').slice(0, 6) })}
              />
            ) : (
              <TextInput label="Edizione" description="Vuota se è una regular." maxLength={60} {...testo('edizione')} />
            )}
          </div>
          <TextInput label={parole.gruppo} maxLength={60} list="gruppi" {...testo('gruppo')} />
          <datalist id="gruppi">
            {gruppi(voci).map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          <CampoCopertina titolo={campi.nome} file={aperto?.cop} nome="foto" copertina={copertina} />
          {/* ciò che si ha già non torna tra le cose da comprare */}
          {(!id || iniziali.cercato) && (
            <Input.Wrapper label="Dove" labelElement="div">
              <SegmentedControl
                fullWidth
                aria-label="Dove"
                value={campi.cercato ? 'cercato' : 'mio'}
                onChange={(v) => {
                  const cercato = v === 'cercato'
                  // era da comprare: entra oggi, salvo scrivere un'altra data
                  metti({ cercato, ...(!cercato && iniziali.cercato && !campi.aggiunta && { aggiunta: oggi() }) })
                }}
                data={[
                  { value: 'mio', label: 'Nella collezione' },
                  { value: 'cercato', label: 'Da comprare' },
                ]}
              />
            </Input.Wrapper>
          )}
          <TextInput label="Data di aggiunta" type="date" disabled={campi.cercato} {...testo('aggiunta')} />
          <Textarea label="Note" rows={2} maxLength={500} {...testo('note')} />
          <Fondo>
            <Text role="alert" mb="xs" c="var(--rosso-testo)" hidden={!copertina.guasto}>
              {copertina.guasto}
            </Text>
            <Group justify="space-between">
              {id ? (
                <Button variant="subtle" color="red" c="var(--rosso-testo)" ml={-12} px={12} onClick={suElimina}>
                  Elimina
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
