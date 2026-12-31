// Un GitHub che vive nella memoria della demo: l'app lo usa con lo stesso codice di quello vero.
import { COLLEZIONI, NOMI_COLLEZIONI, parte } from '../domain/collezioni'
import { testo } from '../domain/unione'
import { collezioneDemo } from './dati'

export const CHIAVE = 'demo'
const attesa = () => new Promise((f) => setTimeout(f, 150))
const risposta = (stato: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status: stato })
const inBase64 = (t: string) => {
  let s = ''
  for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b)
  return btoa(s)
}
const byte = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0))

/** Una foto disegnata: nessun file da distribuire e nessun diritto di altri. */
async function disegna(nome: string) {
  const c = document.createElement('canvas')
  const quadrata = /-[fl]\d/.test(nome)
  c.width = 600
  c.height = quadrata ? 600 : 900
  const g = c.getContext('2d')!
  const tinta = [...nome].reduce((n, x) => (n * 31 + x.charCodeAt(0) * 83) % 360, 7)
  const fondo = g.createLinearGradient(0, 0, 0, c.height)
  fondo.addColorStop(0, `hsl(${tinta} 60% 65%)`)
  fondo.addColorStop(1, `hsl(${(tinta + 60) % 360} 55% 30%)`)
  g.fillStyle = fondo
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = 'rgb(255 255 255 / 0.75)'
  g.beginPath()
  g.arc(300, c.height * 0.4, 140, 0, 7)
  g.fill()
  // righe sottili: ingrandendo la foto si vede se resta nitida
  g.fillStyle = 'rgb(0 0 0 / 0.6)'
  for (let i = 0; i < 20; i++) g.fillRect(180, c.height * 0.75 + i * 6, 240, 1 + (i % 3))
  return new Promise<Blob>((f) => c.toBlob((b) => f(b!), 'image/jpeg', 0.85))
}

export function creaGitHub(m: Storage) {
  const leggi = (nome: string) => m.getItem('github/' + nome)
  const scrivi = (nome: string, t: string) => m.setItem('github/' + nome, t)
  const sha = (t: string) => String([...t].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7))
  return {
    riempi() {
      const d = collezioneDemo()
      for (const c of NOMI_COLLEZIONI) scrivi(COLLEZIONI[c].file, testo(parte(d, c)))
    },
    async rispondi(url: string, o: RequestInit = {}) {
      await attesa()
      if (!navigator.onLine) throw new TypeError('senza rete')
      if (new Headers(o.headers).get('Authorization') !== 'Bearer ' + CHIAVE) return risposta(401)
      const nome = new URL(url).pathname.split('/contents/')[1]
      if (!nome) return risposta(200)
      const c = leggi(nome)
      if (o.method === 'PUT') {
        const d = JSON.parse(o.body as string)
        if (nome.startsWith('copertine/')) {
          try {
            scrivi(nome, d.content)
          } catch {
            return risposta(507) // la memoria della scheda è piena
          }
        } else {
          if (d.sha !== (c === null ? undefined : sha(c))) return risposta(409)
          scrivi(nome, new TextDecoder().decode(byte(d.content)))
        }
        return risposta(200)
      }
      if (nome.startsWith('copertine/')) {
        if (c !== null) return new Response(byte(c))
        return /\/demo-\w+\.jpg$/.test(nome) ? new Response(await disegna(nome)) : risposta(404)
      }
      return c === null ? risposta(404) : risposta(200, { sha: sha(c), content: inBase64(c) })
    },
  }
}
