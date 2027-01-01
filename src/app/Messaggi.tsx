import { useEffect, useRef } from 'react'
import { Button } from '@mantine/core'
import { chiudiMessaggio, useMessaggio } from '../shared/messaggio'
import stile from './Messaggi.module.css'

/** Conferma dell'ultima modifica, con "Annulla". Sparisce dopo 6 secondi. */
export function Messaggi() {
  const messaggio = useMessaggio()
  useEffect(() => {
    if (!messaggio) return
    const t = setTimeout(chiudiMessaggio, 6000)
    return () => clearTimeout(t)
  }, [messaggio])
  // il messaggio può comparire sotto il dito: il secondo di due tocchi nello stesso punto non deve premere "Annulla"
  const doppio = useRef(false)
  useEffect(() => {
    let prima = { x: 0, y: 0, quando: -Infinity }
    function guarda({ clientX: x, clientY: y, timeStamp: quando }: MouseEvent) {
      doppio.current = quando - prima.quando < 500 && Math.hypot(x - prima.x, y - prima.y) < 40
      prima = { x, y, quando }
    }
    // in cattura: prima che il tocco arrivi al pulsante
    document.addEventListener('click', guarda, true)
    return () => document.removeEventListener('click', guarda, true)
  }, [])
  return (
    <div role="status" className={stile.posto}>
      {messaggio && (
        <div className={stile.messaggio}>
          <span>{messaggio.testo}</span>
          <Button
            variant="transparent"
            color="verde.2"
            onClick={() => {
              if (doppio.current) return
              messaggio.annulla()
              chiudiMessaggio()
            }}
          >
            Annulla
          </Button>
        </div>
      )}
    </div>
  )
}
