import { useEffect } from 'react'
import { elencoOggetti } from '../domain/oggetti'
import { elenco } from '../domain/serie'
import type { Dati } from '../domain/tipi'
import { tipoDi } from '../domain/tipoSerie'
import { caricaCopertine, pulisciCopertine } from '../services/copertine'
import { daInviare } from '../services/dispositivo'
import { sincronizza } from '../services/sincronizza'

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
    const copertine = [
      ...elenco(d).map(([, s]) => [tipoDi(s), s.cop] as const),
      ...elencoOggetti(d).map(([, o]) => [o.tipo, o.cop] as const),
    ]
    caricaCopertine(copertine)
    // solo a sincronizzazione finita: prima i dati possono essere incompleti
    if (stato === 'Sincronizzato') pulisciCopertine(copertine.map(([, cop]) => cop)).catch(() => {})
  }, [d, stato, vista])
}
