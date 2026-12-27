import { useEffect, useRef, type ReactNode } from 'react'
import stile from './Finestra.module.css'

/** Finestra sopra la pagina: si apre quando compare e chiama `chiudi` anche con Esc. */
export function Finestra({ id, chiudi, children }: { id: string; chiudi: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal()
  }, [])
  return (
    <dialog id={id} ref={ref} className={stile.finestra} onClose={chiudi}>
      {children}
    </dialog>
  )
}

export const Pulsanti = ({ children }: { children: ReactNode }) => <div className={stile.pulsanti}>{children}</div>
