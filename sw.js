// Tiene una copia dell'app per aprirla senza rete. La copia si aggiorna in sottofondo:
// una versione nuova si vede dalla seconda apertura. I dati non passano da qui.
const COPIA='manga-app',FILE=['./','app.js','stile.css','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png']
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(COPIA).then(c=>c.addAll(FILE.map(f=>new Request(f,{cache:'reload'})))))})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 e.respondWith(caches.open(COPIA).then(async c=>{
  const vecchia=await c.match(e.request,{ignoreSearch:true})
  const nuova=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(u.origin+u.pathname,r.clone());return r})
  if(vecchia){e.waitUntil(nuova.catch(()=>{}));return vecchia}
  return nuova}))})
