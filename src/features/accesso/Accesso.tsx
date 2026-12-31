import { useState, type FormEvent } from 'react'
import { Button, PasswordInput, Text, Title } from '@mantine/core'
import { chiave, soloQui } from '../../services/dispositivo'
import { collega } from '../../services/github'
import stile from './Accesso.module.css'

interface Props {
  entra: () => void
  /** C'è se si arriva dall'app, per cambiare la chiave o collegarla. */
  annulla?: () => void
}

export function Accesso({ entra, annulla }: Props) {
  const [errore, setErrore] = useState('')
  const [attesa, setAttesa] = useState(false)

  async function invia(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const k = String(new FormData(e.currentTarget).get('password')).trim()
    setErrore('')
    setAttesa(true)
    try {
      await collega(k)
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
            Incolla la chiave di accesso a GitHub. Verrà salvata in questo browser
            {chiave.get() && ' al posto di quella di prima'}.
          </>
        ) : (
          <>
            Per vedere la tua collezione, incolla la chiave di accesso a GitHub. Verrà salvata in questo browser, così
            non dovrai inserirla ogni volta.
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
          value="libreria"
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
    </main>
  )
}
