// Tiene una copia dell'app per aprirla senza rete. I dati non passano da qui.
// VERSIONE la scrive versione.py: se cambia, il browser scarica la copia nuova e l'app propone "Aggiorna".
const VERSIONE='375ff387bb'
const COPIA='libreria-'+VERSIONE,FILE=['./','app.js','stile.css','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(COPIA)
 await Promise.all(FILE.map(async f=>{const r=await fetch(f+'?v='+VERSIONE,{cache:'reload'});if(!r.ok)throw new Error(f);await c.put(f,r)}))
 // la prima versione (copia 'manga-app') non sa proporre l'aggiornamento: la si sostituisce subito
 if(await caches.has('manga-app'))self.skipWaiting()})()))
self.addEventListener('message',e=>{if(e.data==='aggiorna')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k==='manga-app'||(k.startsWith('libreria-')&&k!==COPIA))await caches.delete(k)
 await self.clients.claim()})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{const c=await caches.open(COPIA)
  return await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request)})())})
