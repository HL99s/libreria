import { useEffect } from 'react'
import { copertineDi } from '../domain/esportazione'
import type { Dati } from '../domain/tipi'
import { caricaCopertine, pulisciCopertine } from '../services/copertine'
import { daInviare } from '../services/dispositivo'
import { controlla, sincronizza } from '../services/sincronizza'

const OGNI = 120_000

/** Sincronizza all'apertura, quando torna la rete o si riapre l'app e ogni 2 minuti finché è visibile, e scarica le copertine che mancano. */
export function useSincronizzazione(d: Dati, stato: string, vista: string) {
  useEffect(() => {
    const visibile = () => {
      if (!document.hidden || daInviare.get()) sincronizza()
    }
    sincronizza()
    addEventListener('online', sincronizza)
    // sul PC una finestra coperta solo in parte resta visibile: tornandoci arriva solo questo
    addEventListener('focus', controlla)
    const timer = setInterval(controlla, OGNI)
    document.addEventListener('visibilitychange', visibile)
    return () => {
      clearInterval(timer)
      removeEventListener('online', sincronizza)
      removeEventListener('focus', controlla)
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [])

  // anche a ogni cambio di stato o di vista: così si ritenta con quelle non arrivate
  useEffect(() => {
    const copertine = copertineDi(d)
    caricaCopertine(copertine)
    // solo a sincronizzazione finita: prima i dati possono essere incompleti
    if (stato === 'Sincronizzato') pulisciCopertine(copertine.map(([, cop]) => cop)).catch(() => {})
  }, [d, stato, vista])
}
