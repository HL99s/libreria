import type { ReactNode } from 'react'
import stile from './Schede.module.css'

/** Griglia di schede, con un messaggio se non ce ne sono. */
export function Lista({ vuoto, children }: { vuoto?: string | false; children: ReactNode }) {
  return (
    <main id="lista" className={stile.lista}>
      {vuoto ? <p className={stile.vuoto}>{vuoto}</p> : children}
    </main>
  )
}
