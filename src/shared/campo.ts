import { useEffect } from 'react'

/** Per i campi data: senza, si può scrivere un anno di cinque cifre, e la copia esportata non si potrebbe importare. */
export const ULTIMO_GIORNO = '9999-12-31'

/** Con modifiche non salvate il browser chiede conferma prima di ricaricare o chiudere la pagina. */
export function useAvvisaUscita(cambiato: boolean) {
  useEffect(() => {
    if (!cambiato) return
    const ferma = (e: Event) => e.preventDefault()
    addEventListener('beforeunload', ferma)
    return () => removeEventListener('beforeunload', ferma)
  }, [cambiato])
}

/** Dopo un errore riporta al campo da correggere: con il modulo scorso in basso non si vedrebbe perché non si salva. */
export function tornaAlCampo(campo: HTMLElement | null) {
  campo?.focus({ preventScroll: true })
  // a parte: se il campo aveva già il fuoco, `focus` non lo riporterebbe in vista
  campo?.scrollIntoView({ block: 'nearest' })
}
