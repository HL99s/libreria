import { useEffect } from 'react'
import { elencoOggetti } from '../dominio/oggetti'
import { elenco } from '../dominio/serie'
import type { Dati } from '../dominio/tipi'
import { tipoDi } from '../dominio/tipo'
import { caricaCopertine } from '../servizi/copertine'
import { daInviare } from '../servizi/dispositivo'
import { sincronizza } from '../servizi/sincronizza'

/** Sincronizza all'apertura, quando torna la rete o si riapre l'app, e scarica le copertine che mancano. */
export function useSincronizzazione(d: Dati, stato: string, vista: string) {
  useEffect(() => {
    const visibile = () => {
      if (!document.hidden || daInviare.get()) sincronizza()
    }
    sincronizza()
    addEventListener('online', sincronizza)
    document.addEventListener('visibilitychange', visibile)
    return () => {
      removeEventListener('online', sincronizza)
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [])

  // anche a ogni cambio di stato o di vista: così si ritenta con quelle non arrivate
  useEffect(() => {
    caricaCopertine([
      ...elenco(d).map(([, s]) => [tipoDi(s), s.cop] as const),
      ...elencoOggetti(d).map(([, o]) => [o.tipo, o.cop] as const),
    ])
  }, [d, stato, vista])
}
