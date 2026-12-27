import { useState, type FormEvent } from 'react'
import { Button, PasswordInput, Text, Title } from '@mantine/core'
import { chiave, soloQui } from '../../servizi/dispositivo'
import { collega } from '../../servizi/github'
import stile from './Accesso.module.css'

export function Accesso({ entra }: { entra: () => void }) {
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
        Per vedere la tua collezione, incolla la chiave di accesso a GitHub. Verrà salvata in questo browser, così non
        dovrai inserirla ogni volta.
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
          autoFocus={!!chiave.get()}
          visibilityToggleButtonProps={{ 'aria-label': 'Mostra o nascondi la chiave' }}
        />
        <Text role="alert" c="var(--rosso-testo)">
          {errore}
        </Text>
        <Button type="submit" fullWidth loading={attesa}>
          Collega
        </Button>
      </form>
      <Button
        variant="subtle"
        onClick={() => {
          soloQui.set(true)
          entra()
        }}
      >
        Usa solo su questo dispositivo
      </Button>
    </main>
  )
}
