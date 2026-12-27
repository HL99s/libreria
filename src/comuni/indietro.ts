import { useEffect, useLayoutEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/** Le finestre aperte, l'ultima è quella sopra. */
const aperte: (() => void)[] = []

/** Finché il componente esiste, "Indietro" lo chiude invece di cambiare pagina. */
export function useChiudiConIndietro(chiudi: () => void) {
  const attuale = useRef(chiudi)
  useLayoutEffect(() => {
    attuale.current = chiudi
  })
  useLayoutEffect(() => {
    const f = () => attuale.current()
    aperte.push(f)
    return () => void aperte.splice(aperte.indexOf(f), 1)
  }, [])
}

/** Da usare una volta sola, intorno alle pagine: React Router accetta un solo blocco alla volta. */
export function useIndietro() {
  const blocco = useBlocker(({ historyAction }) => historyAction === 'POP' && aperte.length > 0)
  useEffect(() => {
    if (blocco.state !== 'blocked') return
    blocco.reset()
    aperte.at(-1)?.()
  }, [blocco])
}
