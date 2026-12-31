// Ogni modifica alla collezione passa da qui, così viene sempre salvata e inviata.
import type { Oggetti } from '../domain/oggetti'
import type { Dati, Serie } from '../domain/tipi'
import { dati, salva } from './archivio'
import { collegato, daInviare } from './dispositivo'
import { programma } from './sincronizza'

/** Modifica una serie (o la crea) e programma l'invio. */
export function cambia(id: string, f: (s: Serie) => Serie) {
  const d = dati.get()
  const nuova = f(d.serie[id])
  if (nuova === d.serie[id]) return
  registra({ ...d, serie: { ...d.serie, [id]: nuova } })
}

/** Modifica o aggiunge Funko e LEGO, anche più d'uno insieme: `f` restituisce solo quelli da scrivere. */
export function cambiaOggetti(f: (o: Oggetti) => Oggetti) {
  const d = dati.get()
  const nuovi = Object.entries(f(d.oggetti || {})).filter(([id, o]) => o !== d.oggetti?.[id])
  if (nuovi.length) registra({ ...d, oggetti: { ...d.oggetti, ...Object.fromEntries(nuovi) } })
}

function registra(d: Dati) {
  daInviare.set(true)
  salva(d)
  programma()
}

/**
 * Cambia tutta la collezione insieme e restituisce quella di prima. Mai con GitHub collegato, nemmeno se la chiave è
 * stata inserita nel frattempo: cambierebbe tutti i dispositivi.
 */
export function sostituisciTutto(f: (d: Dati) => Dati) {
  if (collegato()) throw new Error('GitHub collegato')
  const prima = dati.get()
  try {
    registra(f(prima))
  } catch (e) {
    // memoria piena: le serie possono essere già scritte e gli oggetti no
    salva(prima)
    throw e
  }
  return prima
}

export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
