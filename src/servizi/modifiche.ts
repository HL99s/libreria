// Ogni modifica alla collezione passa da qui, così viene sempre salvata e inviata.
import type { Serie } from '../dominio/tipi'
import { dati, salva } from './archivio'
import { daInviare } from './dispositivo'
import { programma } from './sincronizza'

/** Modifica una serie (o la crea) e programma l'invio. */
export function cambia(id: string, f: (s: Serie) => Serie) {
  const d = dati.get()
  const nuova = f(d.serie[id])
  if (nuova === d.serie[id]) return
  daInviare.set(true)
  salva({ ...d, serie: { ...d.serie, [id]: nuova } })
  programma()
}

export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
