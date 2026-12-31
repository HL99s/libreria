import { useState, type FormEvent } from 'react'
import { Button, PasswordInput, Text, Title } from '@mantine/core'
import { apriDemo, inDemo } from '../../demo/barriera'
import { inBreve } from '../../domain/riepilogo'
import { dati, svuota } from '../../services/archivio'
import { chiave, questo, soloQui } from '../../services/dispositivo'
import { controllaChiave } from '../../services/github'
import { Conferma } from '../../shared/Conferma'
import { Importa } from '../../shared/Importa'
import stile from './Accesso.module.css'

interface Props {
  entra: () => void
  /** C'è se si arriva dall'app, per cambiare la chiave o collegarla. */
  annulla?: () => void
}

export function Accesso({ entra, annulla }: Props) {
  const [errore, setErrore] = useState('')
  const [attesa, setAttesa] = useState(false)
  const [importa, setImporta] = useState(false)
  /** La chiave scritta, in attesa della conferma a eliminare ciò che c'è già in questo browser. */
  const [daConfermare, setDaConfermare] = useState<string | null>(null)

  function invia(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const k = String(new FormData(e.currentTarget).get('password')).trim()
    setErrore('')
    // con una chiave da sostituire la collezione qui è già quella di GitHub
    if (!chiave.get() && inBreve(dati.get())) setDaConfermare(k)
    else void collega(k)
  }

  async function collega(k: string) {
    setDaConfermare(null)
    setAttesa(true)
    // altrimenti ciò che è solo qui si unirebbe alla collezione vera
    if (!chiave.get()) svuota()
    try {
      await controllaChiave(k)
      chiave.set(k)
      entra()
    } catch (x) {
      setErrore((x as Error).message)
      setAttesa(false)
    }
  }

  return (
    <main className={stile.accesso}>
      <Title order={1}>Libreria</Title>
      <p>
        {annulla ? (
          <>
            Incolla la chiave di accesso a GitHub. Verrà salvata in {questo()}
            {chiave.get() && ' al posto di quella di prima'}.
          </>
        ) : (
          <>
            Per vedere la tua collezione, incolla la chiave di accesso a GitHub. Verrà salvata in {questo()}, così non
            dovrai inserirla ogni volta.
          </>
        )}
      </p>
      <form onSubmit={invia}>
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
          aria-describedby="errore"
          autoFocus={!!chiave.get()}
          visibilityToggleButtonProps={{ 'aria-label': 'Mostra o nascondi la chiave' }}
        />
        {inDemo && (
          <Text size="sm" c="var(--tenue)">
            Nella demo la chiave è: demo
          </Text>
        )}
        <Text id="errore" role="alert" mih="1.55em" c="var(--rosso-testo)">
          {errore}
        </Text>
        <Button type="submit" fullWidth loading={attesa}>
          Collega
        </Button>
      </form>
      {annulla ? (
        <Button variant="default" onClick={annulla}>
          Annulla
        </Button>
      ) : (
        <Button
          variant="subtle"
          onClick={() => {
            soloQui.set(true)
            entra()
          }}
        >
          Continua senza GitHub
        </Button>
      )}
      {!annulla && (
        <>
          <Text size="sm" c="var(--tenue)" ta="center">
            Senza GitHub la collezione resta solo in {questo()}: se ne cancelli i dati, la perdi.
          </Text>
          <Button variant="subtle" onClick={() => setImporta(true)}>
            Importa una copia
          </Button>
          {!inDemo && (
            <Button variant="subtle" onClick={apriDemo}>
              Prova la demo
            </Button>
          )}
        </>
      )}
      {importa && (
        <Importa
          chiudi={() => setImporta(false)}
          fatto={() => {
            soloQui.set(true)
            entra()
          }}
        />
      )}
      {daConfermare !== null && (
        <Conferma
          titolo="Qui c'è già una collezione"
          no="Annulla"
          si="Elimina e collega"
          perde
          chiudi={() => setDaConfermare(null)}
          conferma={() => void collega(daConfermare)}
        >
          In {questo()} c'è una collezione che non è su GitHub: {inBreve(dati.get())}. Per collegarti viene eliminata
          subito, prima di controllare la chiave, e non si può recuperare. Se vuoi tenerne una copia, prima esportala
          dalle Impostazioni. Quella su GitHub non cambia.
        </Conferma>
      )}
    </main>
  )
}
