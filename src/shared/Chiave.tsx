import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Anchor, Button, PasswordInput, Stack, Text } from '@mantine/core'
import { inDemo } from '../demo/barriera'
import { inBreve } from '../domain/riepilogo'
import { dati, svuota } from '../services/archivio'
import { chiave, collegato, questo } from '../services/dispositivo'
import { controllaChiave } from '../services/github'
import { sincronizza } from '../services/sincronizza'
import { Conferma } from './Conferma'
import { Finestra } from './Finestra'

/** Il modulo di GitHub già compilato: resta da scegliere il repository, che l'indirizzo non può indicare. */
const CREA = 'https://github.com/settings/personal-access-tokens/new?name=libreria&contents=write&expires_in=366'

interface Props {
  /** La chiave va bene ed è salvata. */
  fatto: () => void
  /** C'è quando il modulo sta in una finestra. */
  chiudi?: () => void
}

/** Il campo per collegare GitHub o cambiare la chiave. */
export function ModuloChiave({ fatto, chiudi }: Props) {
  const [errore, setErrore] = useState('')
  const [attesa, setAttesa] = useState(false)
  /** La chiave scritta, in attesa della conferma a eliminare la collezione che è solo qui. */
  const [daConfermare, setDaConfermare] = useState<string | null>(null)
  // chiusa la finestra durante il controllo, la chiave non si salva più
  const aperto = useRef(true)
  useEffect(() => {
    aperto.current = true
    return () => void (aperto.current = false)
  }, [])

  function invia(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const k = String(new FormData(e.currentTarget).get('password')).trim()
    setErrore('')
    // con una chiave da sostituire la collezione qui è già quella di GitHub
    if (!collegato() && inBreve(dati.get())) setDaConfermare(k)
    else void collega(k)
  }

  async function collega(k: string) {
    setDaConfermare(null)
    setAttesa(true)
    // altrimenti ciò che è solo qui si unirebbe alla collezione vera
    if (!collegato()) svuota()
    try {
      await controllaChiave(k)
      if (!aperto.current) return
      chiave.set(k)
      fatto()
    } catch (x) {
      setErrore((x as Error).message)
      setAttesa(false)
    }
  }

  const nota = inDemo
    ? 'Nella demo la chiave è "demo".'
    : collegato()
      ? `Prende il posto di quella di prima, in ${questo()}.`
      : `Si inserisce una volta sola: resta salvata in ${questo()}.`
  const modulo = (
    <form onSubmit={invia}>
      <Stack gap="xs">
        {/* serve al password manager per dare un nome alla chiave */}
        <input
          className="nascosto"
          name="username"
          type="text"
          autoComplete="username"
          // altrimenti proporrebbe di salvare la chiave della demo al posto di quella vera
          value={inDemo ? 'demo' : 'libreria'}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
        />
        {chiudi && !inDemo && (
          <Text size="sm">
            <Anchor inherit href={CREA} target="_blank" rel="noreferrer">
              Crea la chiave su GitHub
            </Anchor>
            : in "Repository access" scegli solo libreria-dati, poi incollala qui.
          </Text>
        )}
        <PasswordInput
          size="md"
          label="Chiave di accesso"
          name="password"
          autoComplete="current-password"
          autoCapitalize="off"
          spellCheck={false}
          required
          withAsterisk={false}
          error={!!errore}
          aria-describedby="nota-chiave"
          data-autofocus={!!chiudi || undefined}
          visibilityToggleButtonProps={{ 'aria-label': 'Mostra o nascondi la chiave' }}
        />
        {/* l'errore prende il posto della spiegazione, con lo spazio per il più lungo: i pulsanti non si spostano */}
        <Text
          component="div"
          id="nota-chiave"
          size="sm"
          c="var(--tenue)"
          mih="var(--nota, 4.5em)"
          style={{ textWrap: 'pretty' }}
        >
          <Text inherit role="alert" c="var(--rosso-testo)">
            {errore}
          </Text>
          {!errore && nota}
        </Text>
        <Button type="submit" fullWidth loading={attesa}>
          Collega
        </Button>
        {chiudi && (
          <Button variant="default" onClick={chiudi}>
            Annulla
          </Button>
        )}
      </Stack>
    </form>
  )
  const domanda = daConfermare !== null && (
    <Conferma
      titolo="Qui c'è già una collezione"
      no="Annulla"
      si="Elimina e collega"
      perde
      esportabile
      chiudi={() => setDaConfermare(null)}
      conferma={() => void collega(daConfermare)}
    >
      In {questo()} c'è una collezione che non è su GitHub: {inBreve(dati.get())}. Per collegarti viene eliminata
      subito, prima di controllare la chiave, e non si può recuperare. Quella su GitHub non cambia.
    </Conferma>
  )
  const tutto = (
    <>
      {modulo}
      {domanda}
    </>
  )
  if (!chiudi) return tutto
  return (
    <Finestra titolo={collegato() ? 'Nuova chiave' : 'Collega GitHub'} chiudi={chiudi} coperta={daConfermare !== null}>
      {tutto}
    </Finestra>
  )
}

/** Dall'app già aperta: la pagina resta dov'è, e appena la chiave è salvata si sincronizza. */
export const FinestraChiave = ({ chiudi }: { chiudi: () => void }) => (
  <ModuloChiave
    chiudi={chiudi}
    fatto={() => {
      void sincronizza()
      chiudi()
    }}
  />
)
