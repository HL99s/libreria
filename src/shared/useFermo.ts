import { useEffect, useRef } from 'react'

/**
 * Il segnale che scatta quando la finestra si chiude: ciò che è in corso non deve più salvare nulla. Si chiede ogni
 * volta, perché in sviluppo React monta due volte e il primo sarebbe già scattato.
 */
export function useFermo() {
  const fermo = useRef(new AbortController())
  useEffect(() => {
    const c = new AbortController()
    fermo.current = c
    return () => c.abort()
  }, [])
  return () => fermo.current.signal
}
