import { useState, type FormEvent } from 'react'
import { chiave, soloQui } from '../servizi/dispositivo'
import { collega } from '../servizi/github'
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
    <main id="accesso" className={stile.accesso}>
      <h1>Libreria</h1>
      <p>Incolla la chiave di accesso a GitHub. Resta in questo browser e, se vuoi, nel tuo password manager.</p>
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
        <label>
          Chiave di accesso
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            autoCapitalize="off"
            spellCheck={false}
            required
            autoFocus={!!chiave.get()}
          />
        </label>
        <button className="pieno" disabled={attesa}>
          Collega
        </button>
      </form>
      <p className="errore" role="alert">
        {errore}
      </p>
      <button
        className="testo"
        onClick={() => {
          soloQui.set(true)
          entra()
        }}
      >
        Usa solo su questo dispositivo
      </button>
    </main>
  )
}
