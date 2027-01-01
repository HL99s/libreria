// Ogni modifica alla collezione passa da qui, così viene sempre salvata e inviata.
import type { Oggetti } from '../domain/oggetti'
import type { Dati, Serie } from '../domain/tipi'
import { dati, salva } from './archivio'
import { deposito } from './deposito'
import { collegato, daInviare } from './dispositivo'
import { programma } from './sincronizza'

/** L'ultima modifica non è stata salvata, perché la memoria è piena. Lo dice una finestra, `MemoriaPiena`. */
export const nonSalvata = deposito(false)

/** Modifica una serie (o la crea) e programma l'invio. */
export function cambia(id: string, f: (s: Serie) => Serie) {
  const d = dati.get()
  const nuova = f(d.serie[id])
  if (nuova === d.serie[id]) return
  registraOAvvisa({ ...d, serie: { ...d.serie, [id]: nuova } })
}

/** Modifica o aggiunge Funko e LEGO, anche più d'uno insieme: `f` restituisce solo quelli da scrivere. */
export function cambiaOggetti(f: (o: Oggetti) => Oggetti) {
  const d = dati.get()
  const nuovi = Object.entries(f(d.oggetti || {})).filter(([id, o]) => o !== d.oggetti?.[id])
  if (nuovi.length) registraOAvvisa({ ...d, oggetti: { ...d.oggetti, ...Object.fromEntries(nuovi) } })
}

/** Se non riesce lancia un errore, e sul dispositivo resta tutto come prima. */
function registra(d: Dati) {
  const prima = dati.get()
  const inviare = daInviare.get()
  try {
    daInviare.set(true)
    salva(d)
  } catch (e) {
    try {
      // le serie possono essere già scritte e gli oggetti no
      salva(prima)
    } finally {
      daInviare.set(inviare)
    }
    throw e
  }
  programma()
}
/** L'errore prosegue: così chi ha chiesto la modifica non la dà per fatta, e un modulo resta aperto. */
function registraOAvvisa(d: Dati) {
  try {
    registra(d)
  } catch (e) {
    nonSalvata.set(true)
    throw e
  }
}

/**
 * Cambia tutta la collezione insieme e restituisce quella di prima. Mai con GitHub collegato, nemmeno se la chiave è
 * stata inserita nel frattempo: cambierebbe tutti i dispositivi.
 */
export function sostituisciTutto(f: (d: Dati) => Dati) {
  if (collegato()) throw new Error('GitHub collegato')
  const prima = dati.get()
  registra(f(prima))
  return prima
}

export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
