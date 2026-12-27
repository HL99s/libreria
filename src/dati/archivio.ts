// La collezione su questo dispositivo. Chi la modifica passa da qui, così viene sempre salvata e inviata.
import { deposito } from './deposito'
import { chiave, daInviare } from './dispositivo'
import { programma } from './sincronizza'
import type { Dati, Serie } from './tipi'

function leggi(): Dati {
  try {
    const d = JSON.parse(localStorage.getItem('manga')!)
    if (d?.serie) return d
  } catch {
    // copia locale assente o rovinata: si riparte da vuoto e si riprende da GitHub
  }
  return { versione: 1, serie: {} }
}

export const dati = deposito<Dati>(leggi())

export function salva(d: Dati) {
  localStorage.setItem('manga', JSON.stringify(d))
  dati.set(d)
}

/** Modifica una serie (o la crea) e programma l'invio. */
export function cambia(id: string, f: (s: Serie) => Serie) {
  const d = dati.get()
  daInviare.set(true)
  salva({ ...d, serie: { ...d.serie, [id]: f(d.serie[id]) } })
  programma()
}

export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const collegato = () => !!chiave.get()
