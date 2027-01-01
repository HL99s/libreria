// sw.js cambia a ogni pubblicazione: la versione nuova si scarica da sola e aspetta che si tocchi "Aggiorna".
import { deposito } from './deposito'

export const nuovaVersione = deposito(false)
let registrazione: Promise<ServiceWorkerRegistration> | undefined
let richiesto = false

export async function aggiorna() {
  richiesto = true
  const pronta = (await registrazione)?.waiting
  if (pronta) pronta.postMessage('aggiorna')
  else location.reload()
}

const ATTESA = 8000

/**
 * C'è una versione nuova? Si chiede prima di sincronizzare: quella vecchia potrebbe non conoscere più il formato dei
 * dati. Se non si riesce a saperlo (rete debole, installazione fallita) si va avanti: i dati non restano bloccati.
 */
export async function daAggiornare(): Promise<boolean> {
  if (nuovaVersione.get()) return true
  // la prima installazione non è un aggiornamento. Mentre si chiude l'app non c'è tempo per chiedere
  if (!registrazione || !navigator.serviceWorker.controller || document.hidden) return false
  try {
    const reg = await Promise.race([
      registrazione.then(async (r) => {
        await r.update()
        const nuova = r.installing
        // anche scaricarla può non finire mai: resta nello stesso limite di tempo
        if (nuova)
          await new Promise<void>((fatto) => {
            const guarda = () => nuova.state !== 'installing' && fatto()
            nuova.addEventListener('statechange', guarda)
            guarda()
          })
        return r
      }),
      new Promise<never>((_, no) => setTimeout(no, ATTESA)),
    ])
    if (reg.waiting) nuovaVersione.set(true)
  } catch {
    // si va avanti
  }
  return nuovaVersione.get()
}

export async function seguiVersioni() {
  if (!('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  sw.addEventListener('controllerchange', () => {
    if (richiesto) location.reload()
  })
  try {
    registrazione = sw.register('sw.js', { updateViaCache: 'none' })
    const reg = await registrazione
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
