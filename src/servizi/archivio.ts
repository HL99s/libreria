// La collezione su questo dispositivo. Chi la modifica passa da qui, così viene sempre salvata e inviata.
import { deposito } from './deposito'
import { chiave, daInviare, soloQui } from './dispositivo'
import { programma } from './sincronizza'
import type { Dati, Serie } from '../dominio/tipi'
import { testo, unisci } from '../dominio/unione'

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
  const nuova = f(d.serie[id])
  if (nuova === d.serie[id]) return
  daInviare.set(true)
  salva({ ...d, serie: { ...d.serie, [id]: nuova } })
  programma()
}

/**
 * Toglie da questo dispositivo la chiave, la collezione e le copertine; su GitHub non cambia nulla.
 * Ricarica la pagina, così non resta niente nemmeno in memoria.
 */
export async function scollega() {
  chiave.togli()
  localStorage.removeItem('manga')
  daInviare.set(false)
  soloQui.set(false)
  try {
    await caches.delete('copertine')
  } finally {
    location.reload()
  }
}

/** Riceve le modifiche fatte in un'altra scheda del browser, che altrimenti verrebbero sovrascritte. */
export function seguiAltreSchede() {
  addEventListener('storage', (e) => {
    // scollegato da un'altra scheda: questa ha ancora la collezione in memoria e potrebbe riscriverla
    if (e.key === 'chiave' && !e.newValue) return location.reload()
    if (e.key !== 'manga' || !e.newValue) return
    const altra = leggi()
    const uniti = unisci(dati.get(), altra)
    if (testo(uniti) === testo(altra)) dati.set(altra)
    else salva(uniti)
  })
}

export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const collegato = () => !!chiave.get()
