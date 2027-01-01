// Le copertine stanno nel repository privato e se ne tiene una copia sul dispositivo.
// Un file non cambia mai: una copertina nuova ha un nome nuovo.
import { useSyncExternalStore } from 'react'
import { chiave } from './dispositivo'
import { diSerie, type Collezione } from '../domain/collezioni'
import { perFile } from '../domain/testi'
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

/** La copia sul dispositivo è una comodità: se manca spazio la foto si vede lo stesso, e la prossima volta si riscarica. */
async function conserva(nome: string, r: Response) {
  try {
    await (await caches.open('copertine')).put(copia(nome), r)
  } catch {
    // memoria piena
  }
}

/** Dal dispositivo o, se manca, da GitHub; `undefined` se non c'è. */
export async function leggiCopertina(collezione: Collezione, nome: string) {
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
    await conserva(nome, r.clone())
  }
  return new Blob([await r.arrayBuffer()], { type: 'image/jpeg' })
}
async function prendi(collezione: Collezione, nome: string) {
  const blob = await leggiCopertina(collezione, nome)
  if (blob) mostra(nome, blob)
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

/** Toglie dal dispositivo quelle che non sono tra `usate`. */
export async function pulisciCopertine(usate: (string | undefined)[]) {
  const c = await caches.open('copertine')
  const tenere = new Set(usate)
  for (const r of await c.keys())
    if (!tenere.has(decodeURIComponent(new URL(r.url).pathname.split('/').at(-1)!))) await c.delete(r)
}

/** Riduce la foto scelta a 800 pixel di larghezza: bastano anche quando si ingrandisce. */
export async function riduci(file: File): Promise<Blob> {
  const b = await createImageBitmap(file)
  const c = document.createElement('canvas')
  c.width = Math.min(800, b.width)
  c.height = Math.round((b.height * c.width) / b.width)
  const disegno = c.getContext('2d')!
  // il JPEG non ha trasparenza: senza, lo sfondo di un PNG trasparente diventerebbe nero
  disegno.fillStyle = '#fff'
  disegno.fillRect(0, 0, c.width, c.height)
  disegno.drawImage(b, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('immagine'))), 'image/jpeg', 0.85))
}

/** Invia una copertina nuova e restituisce il nome del file: il titolo e una sigla, perché non sia mai uno già usato. */
export async function inviaCopertina(collezione: Collezione, titolo: string, blob: Blob) {
  const nome = perFile(titolo) + '-' + Date.now().toString(36) + '.jpg'
  const content = inBase64(new Uint8Array(await blob.arrayBuffer()))
  const invia = () =>
    chiama(url(collezione, nome), {
      method: 'PUT',
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({ message: 'Aggiunge una copertina', content }),
    })
  let r = await invia()
  // GitHub rifiuta due scritture insieme: può essere in corso quella dei dati
  for (let prova = 1; r.status === 409 && prova <= 3; prova++) {
    await new Promise((f) => setTimeout(f, 500 * prova))
    r = await invia()
  }
  if (!r.ok) throw new Errore(`${diSerie(collezione) ? 'Copertina' : 'Foto'} non inviata (${r.status})`)
  await conserva(nome, comeJpeg(blob))
  mostra(nome, blob)
  return nome
}

/** Tiene sul dispositivo una copertina letta da una copia; `false` se c'era già: un nome non si riusa mai. */
export async function conservaCopertina(nome: string, blob: Blob) {
  const c = await caches.open('copertine')
  if (await c.match(copia(nome))) return false
  await c.put(copia(nome), comeJpeg(blob))
  return true
}
export const togliCopertina = async (nome: string) => (await caches.open('copertine')).delete(copia(nome))
