import { chiave } from './dispositivo'

// Repository privato con i dati. La chiave deve avere accesso solo a questo.
export const API = 'https://api.github.com/repos/HL99s/libreria-dati'

/** Errore con un messaggio da mostrare così com'è. */
export class Errore extends Error {}

export async function chiama(url: string, opzioni: RequestInit = {}, k = chiave.get()) {
  let r: Response
  try {
    r = await fetch(url, {
      ...opzioni,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json' },
    })
  } catch {
    throw new Errore('Senza rete')
  }
  if (r.status === 401) throw new Errore('Chiave non valida o scaduta')
  if (r.status === 403 || r.status === 429)
    throw new Errore(
      r.headers.get('x-ratelimit-remaining') === '0'
        ? 'Troppe richieste, riprova più tardi'
        : 'La chiave non ha il permesso di scrittura',
    )
  return r
}

export function inBase64(byte: Uint8Array) {
  let s = ''
  for (const b of byte) s += String.fromCharCode(b)
  return btoa(s)
}
export const codifica = (t: string) => inBase64(new TextEncoder().encode(t))
export const decodifica = (b: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

/** Controlla la chiave e la salva; altrimenti lancia un Errore. */
export async function collega(k: string) {
  if (!/^[\w-]+$/.test(k)) throw new Errore('La chiave contiene caratteri non validi')
  const r = await chiama(API, {}, k)
  if (r.status === 404)
    throw new Errore('La chiave non vede il repository libreria-dati: controlla di averlo selezionato')
  if (!r.ok) throw new Errore('GitHub non risponde (' + r.status + ')')
  chiave.set(k)
}
