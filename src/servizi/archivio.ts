// La collezione su questo dispositivo. Per modificarla si passa da `modifiche.ts`, che la invia anche a GitHub.
import { deposito } from './deposito'
import { chiave, daInviare, soloQui } from './dispositivo'
import { conEdizione } from '../dominio/oggetti'
import type { Dati } from '../dominio/tipi'
import { testo, unisci } from '../dominio/unione'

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
  return { ...(d?.serie ? d : { versione: 1, serie: {} }), ...(oggetti && { oggetti: conEdizione(oggetti) }) }
}

export const dati = deposito<Dati>(leggi())

export function salva(d: Dati) {
  const { oggetti, ...serie } = d
  localStorage.setItem('manga', JSON.stringify(serie))
  if (oggetti) localStorage.setItem('oggetti', JSON.stringify(oggetti))
  dati.set(d)
}

/**
 * Toglie da questo dispositivo la chiave, la collezione e le copertine; su GitHub non cambia nulla.
 * Ricarica la pagina, così non resta niente nemmeno in memoria.
 */
export async function scollega() {
  chiave.togli()
  localStorage.removeItem('manga')
  localStorage.removeItem('oggetti')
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
    if ((e.key !== 'manga' && e.key !== 'oggetti') || !e.newValue) return
    const altra = leggi()
    const uniti = unisci(dati.get(), altra)
    if (testo(uniti) === testo(altra)) dati.set(altra)
    else salva(uniti)
  })
}
