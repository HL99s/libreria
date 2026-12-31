// La collezione su questo dispositivo. Per modificarla si passa da `modifiche.ts`, che la invia anche a GitHub.
import { deposito } from './deposito'
import { chiave, daInviare, soloQui } from './dispositivo'
import type { Dati } from '../domain/tipi'
import { baseDi, testo, unisci, type Base } from '../domain/unione'

function voce(nome: string) {
  try {
    return JSON.parse(localStorage.getItem(nome)!)
  } catch {
    // copia locale rovinata: si riparte da vuoto e si riprende da GitHub
  }
}
/** Gli oggetti sono a parte: la versione che conosceva solo le serie riscrive `manga` senza conservare altro. */
function leggi(): Dati {
  const d = voce('manga')
  const oggetti = voce('oggetti')
  return { ...(d?.serie ? d : { versione: 1, serie: {} }), ...(oggetti && { oggetti }) }
}

export const dati = deposito<Dati>(leggi())

export function salva(d: Dati) {
  const { oggetti, ...serie } = d
  localStorage.setItem('manga', JSON.stringify(serie))
  if (oggetti) localStorage.setItem('oggetti', JSON.stringify(oggetti))
  dati.set(d)
}

/** Serve a capire quali campi sono cambiati qui e quali su un altro dispositivo: vedi `unisci`. */
export const base = {
  get(): Base | undefined {
    const b = voce('base')
    return b?.serie ? b : undefined
  },
  set(d: Dati) {
    try {
      localStorage.setItem('base', JSON.stringify(baseDi(d)))
    } catch {
      // memoria piena: una base vecchia farebbe sembrare cambiato qui ciò che è cambiato altrove
      localStorage.removeItem('base')
    }
  },
}

function togliCopia() {
  localStorage.removeItem('base')
  localStorage.removeItem('manga')
  localStorage.removeItem('oggetti')
  daInviare.set(false)
}

/** Toglie la collezione inserita senza GitHub, prima di collegare la chiave. */
export function svuota() {
  togliCopia()
  dati.set({ versione: 1, serie: {} })
}

/**
 * Toglie da questo dispositivo la chiave, la collezione e le copertine; su GitHub non cambia nulla.
 * Ricarica la pagina, così non resta niente nemmeno in memoria.
 */
export async function scollega() {
  chiave.togli()
  togliCopia()
  soloQui.set(false)
  try {
    await caches.delete('copertine')
  } finally {
    // la ricarica conserva lo scorrimento, e la schermata iniziale si aprirebbe a metà
    scrollTo(0, 0)
    location.reload()
  }
}

/** Riceve le modifiche fatte in un'altra scheda del browser, che altrimenti verrebbero sovrascritte. */
export function seguiAltreSchede() {
  addEventListener('storage', (e) => {
    // scollegato o svuotato da un'altra scheda: questa ha ancora la collezione in memoria e potrebbe riscriverla
    if ((e.key === 'chiave' || e.key === 'manga') && !e.newValue) {
      // senza la conferma di un modulo aperto, che permetterebbe di restare
      addEventListener('beforeunload', (x) => x.stopImmediatePropagation(), { capture: true })
      return location.reload()
    }
    if ((e.key !== 'manga' && e.key !== 'oggetti') || !e.newValue) return
    const altra = leggi()
    const uniti = unisci(dati.get(), altra)
    if (testo(uniti) === testo(altra)) dati.set(altra)
    else salva(uniti)
  })
}
