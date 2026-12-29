// Le copertine stanno nel repository privato e se ne tiene una copia sul dispositivo.
// Un file non cambia mai: una copertina nuova ha un nome nuovo.
import { useSyncExternalStore } from 'react'
import { chiave } from './dispositivo'
import type { Collezione } from '../dominio/collezioni'
import { API, chiama, Errore, inBase64 } from './github'

const immagini = new Map<string, string>()
const inArrivo = new Set<string>()
const ascoltatori = new Set<() => void>()

const url = (c: Collezione, nome: string) => `${API}/contents/copertine/${c}/${nome}`
const copia = (nome: string) => 'copertina/' + nome
const comeJpeg = (b: Blob) => new Response(b, { headers: { 'Content-Type': 'image/jpeg' } })

function mostra(nome: string, blob: Blob) {
  immagini.set(nome, URL.createObjectURL(blob))
  for (const f of ascoltatori) f()
}

function ascolta(f: () => void) {
  ascoltatori.add(f)
  return () => void ascoltatori.delete(f)
}
/** Indirizzo dell'immagine, quando è arrivata. */
export const useCopertina = (nome?: string) =>
  useSyncExternalStore(ascolta, () => (nome ? immagini.get(nome) : undefined))

async function prendi(collezione: Collezione, nome: string) {
  const c = await caches.open('copertine')
  let r = await c.match(copia(nome))
  if (!r) {
    if (!chiave.get()) return
    const w = await fetch(url(collezione, nome), {
      signal: AbortSignal.timeout(60_000),
      headers: { Authorization: 'Bearer ' + chiave.get(), Accept: 'application/vnd.github.raw+json' },
    })
    if (!w.ok) return
    r = comeJpeg(await w.blob())
    await c.put(copia(nome), r.clone())
  }
  mostra(nome, new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }))
}

/** Scarica quelle che mancano, quattro alla volta. */
export async function caricaCopertine(copertine: (readonly [Collezione, string | undefined])[]) {
  const coda = copertine.filter(
    (x): x is readonly [Collezione, string] => !!x[1] && !immagini.has(x[1]) && !inArrivo.has(x[1]),
  )
  for (const [, n] of coda) inArrivo.add(n)
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      for (let x = coda.shift(); x; x = coda.shift()) {
        try {
          await prendi(...x)
        } catch {
          // senza rete: si riprova alla prossima occasione
        }
        inArrivo.delete(x[1])
      }
    }),
  )
}

/** Riduce la foto scelta a 400 pixel di larghezza. */
export async function riduci(file: File): Promise<Blob> {
  const b = await createImageBitmap(file)
  const c = document.createElement('canvas')
  c.width = Math.min(400, b.width)
  c.height = Math.round((b.height * c.width) / b.width)
  c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('immagine'))), 'image/jpeg', 0.85))
}

/** Invia una copertina nuova e restituisce il nome del file. */
export async function inviaCopertina(collezione: Collezione, id: string, blob: Blob) {
  const nome = id + '-' + Date.now().toString(36) + '.jpg'
  const content = inBase64(new Uint8Array(await blob.arrayBuffer()))
  const r = await chiama(url(collezione, nome), {
    method: 'PUT',
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({ message: 'Aggiunge una copertina', content }),
  })
  if (!r.ok) throw new Errore('Copertina non inviata (' + r.status + ')')
  const c = await caches.open('copertine')
  await c.put(copia(nome), comeJpeg(blob))
  mostra(nome, blob)
  return nome
}
