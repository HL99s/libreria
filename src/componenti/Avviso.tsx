import { useEffect } from 'react'
import stile from './Avviso.module.css'

export interface Messaggio {
  testo: string
  annulla: () => void
}

/** Messaggio in basso con "Annulla", che sparisce dopo 6 secondi. */
export function Avviso({ messaggio, chiudi }: { messaggio: Messaggio | null; chiudi: () => void }) {
  useEffect(() => {
    if (!messaggio) return
    const t = setTimeout(chiudi, 6000)
    return () => clearTimeout(t)
    // il tempo riparte solo con un messaggio nuovo
    // oxlint-disable-next-line react/exhaustive-deps
  }, [messaggio])

  return (
    <div id="avviso" className={stile.avviso} role="status" hidden={!messaggio}>
      <span>{messaggio?.testo}</span>
      <button
        className="testo"
        onClick={() => {
          chiudi()
          messaggio?.annulla()
        }}
      >
        Annulla
      </button>
    </div>
  )
}
