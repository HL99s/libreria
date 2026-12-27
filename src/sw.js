// Tiene una copia dell'app per aprirla senza rete. I dati non passano da qui.
// Versione ed elenco dei file li scrive vite.config.ts a ogni compilazione: se la versione cambia,
// il browser scarica la copia nuova e l'app propone "Aggiorna".
const VERSIONE = '__VERSIONE__'
const FILE = ['__FILE__']
const COPIA = 'libreria-' + VERSIONE

self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(COPIA)
      await Promise.all(
        FILE.map(async (f) => {
          const r = await fetch(f + '?v=' + VERSIONE, { cache: 'reload' })
          if (!r.ok) throw new Error(f)
          // Per qualche minuto dopo la pubblicazione GitHub può servire ancora la pagina precedente, che cerca file
          // non più esistenti. In quel caso l'installazione fallisce e il browser riprova al controllo successivo.
          if (f === './') {
            const pagina = await r.clone().text()
            for (const [, a] of pagina.matchAll(/"\.\/(assets\/[^"]+)"/g))
              if (!FILE.includes(a)) throw new Error('pagina vecchia')
          }
          await c.put(f, r)
        }),
      )
      // la primissima versione (copia 'manga-app') non sa proporre l'aggiornamento: la si sostituisce subito
      if (await caches.has('manga-app')) self.skipWaiting()
    })(),
  ),
)

self.addEventListener('message', (e) => {
  if (e.data === 'aggiorna') self.skipWaiting()
})

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k === 'manga-app' || (k.startsWith('libreria-') && k !== COPIA)) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  e.respondWith(
    (async () => {
      const c = await caches.open(COPIA)
      return (
        (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)
      )
    })(),
  )
})
