import { useEffect, useLayoutEffect, useRef } from 'react'
import { useBlocker } from 'react-router'
import { deposito } from '../servizi/deposito'

/** Le finestre aperte, l'ultima è quella sopra. */
const aperte: (() => void)[] = []
/** Quante sono. */
export const finestreAperte = deposito(0)

/** Finché il componente esiste, "Indietro" lo chiude invece di cambiare pagina. */
export function useChiudiConIndietro(chiudi: () => void) {
  const attuale = useRef(chiudi)
  useLayoutEffect(() => {
    attuale.current = chiudi
  })
  useLayoutEffect(() => {
    const f = () => attuale.current()
    aperte.push(f)
    finestreAperte.set(aperte.length)
    return () => {
      aperte.splice(aperte.indexOf(f), 1)
      finestreAperte.set(aperte.length)
    }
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
