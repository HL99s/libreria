import { useEffect } from 'react'
import { Button } from '@mantine/core'
import { chiudiMessaggio, useMessaggio } from '../comuni/messaggio'
import stile from './Messaggi.module.css'

/** Conferma dell'ultima modifica, con "Annulla". Sparisce dopo 6 secondi. */
export function Messaggi() {
  const messaggio = useMessaggio()
  useEffect(() => {
    if (!messaggio) return
    const t = setTimeout(chiudiMessaggio, 6000)
    return () => clearTimeout(t)
  }, [messaggio])
  return (
    <div role="status" className={stile.posto}>
      {messaggio && (
        <div className={stile.messaggio}>
          <span>{messaggio.testo}</span>
          <Button
            variant="transparent"
            color="verde.2"
            onClick={() => {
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
