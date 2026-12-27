// sw.js cambia a ogni pubblicazione: la versione nuova si scarica da sola e aspetta che si tocchi "Aggiorna".
import { deposito } from './deposito'

export const nuovaVersione = deposito(false)
let registrazione: ServiceWorkerRegistration | undefined
let richiesto = false

export function aggiorna() {
  richiesto = true
  if (registrazione?.waiting) registrazione.waiting.postMessage('aggiorna')
  else location.reload()
}

export async function seguiVersioni() {
  if (!('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  sw.addEventListener('controllerchange', () => {
    if (richiesto) location.reload()
  })
  try {
    const reg = (registrazione = await sw.register('sw.js', { updateViaCache: 'none' }))
    const pronta = () => {
      if (reg.waiting && sw.controller) nuovaVersione.set(true)
    }
    const segui = () => reg.installing?.addEventListener('statechange', pronta)
    pronta()
    segui()
    reg.addEventListener('updatefound', segui)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reg.update().catch(() => {})
    })
  } catch {
    // senza service worker l'app funziona lo stesso, ma solo con la rete
  }
}
