import { useEffect, useState } from 'react'

/** Da dove si è partiti per aprire la finestra appena chiusa. */
let appena: Element[] = []

/**
 * Chiudendo una finestra la tastiera riparte dal pulsante che l'aveva aperta, non dall'inizio della pagina.
 * Mantine lo fa solo per le finestre che restano nella pagina da chiuse: le nostre esistono solo da aperte.
 */
export function useTornaFuoco() {
  // letto prima che la finestra porti il fuoco al suo interno
  const [partenza] = useState(() => document.activeElement)
  useEffect(() => {
    // se prende il posto di un'altra, il pulsante che l'ha aperta sparisce con quella: vale il punto di partenza di prima
    const da = [partenza, ...appena].filter((e) => e !== null)
    appena = []
    return () => {
      appena = da
      setTimeout(() => {
        if (appena !== da) return
        appena = []
        if (document.activeElement && document.activeElement !== document.body) return
        const e = da.find((x) => x.isConnected && x !== document.body)
        if (e instanceof HTMLElement) e.focus({ preventScroll: true })
      })
    }
  }, [partenza])
}
