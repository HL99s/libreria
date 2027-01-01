import { useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import { deposito } from '../services/deposito'

/** Le finestre aperte, l'ultima è quella sopra. */
const aperte: (() => void)[] = []
/** Quante sono. */
export const finestreAperte = deposito(0)

/** Finché il componente esiste, "Indietro" lo chiude invece di cambiare pagina. Dice se ne ha un altro sopra. */
export function useChiudiConIndietro(chiudi: () => void) {
  const attuale = useRef(chiudi)
  const f = useCallback(() => attuale.current(), [])
  useLayoutEffect(() => {
    attuale.current = chiudi
  })
  useLayoutEffect(() => {
    aperte.push(f)
    finestreAperte.set(aperte.length)
    return () => {
      aperte.splice(aperte.indexOf(f), 1)
      finestreAperte.set(aperte.length)
    }
  }, [f])
  return useSyncExternalStore(finestreAperte.ascolta, () => aperte.includes(f) && aperte.at(-1) !== f)
}

/** Lo stesso per i menù, che esistono sempre: da mettere dentro solo mentre sono aperti. */
export function ChiudiConIndietro({ chiudi }: { chiudi: () => void }) {
  useChiudiConIndietro(chiudi)
  return null
}

/** Torna alla pagina precedente; con un indirizzo aperto direttamente non ce n'è una, e si va a `base`. */
export function useTorna(base: string) {
  const vai = useNavigate()
  const { key } = useLocation()
  return () => void (key === 'default' ? vai(base) : vai(-1))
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
