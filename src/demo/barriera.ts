// La demo: `?demo` nell'indirizzo. Va importato per primo in main.tsx, prima che un altro modulo legga i dati: da qui in
// poi `localStorage`, `caches` e GitHub sono quelli finti, per tutto il codice e per le librerie. Se il browser non lo
// permette ci si ferma: meglio una pagina vuota che la demo sui dati veri.
import { CHIAVE, creaGitHub } from './github'

export const inDemo = typeof location === 'object' && new URLSearchParams(location.search).has('demo')

/** Dove Mantine tiene il tema scelto. */
const TEMA = 'mantine-color-scheme-value'

/** Solo ciò che l'app usa di `caches`; dopo una ricarica le foto si riprendono dal GitHub finto. */
function cacheFinta() {
  const tutte = new Map<string, Map<string, Response>>()
  const assoluto = (r: RequestInfo | URL) => new URL(r instanceof Request ? r.url : r, location.href).href
  return {
    async open(nome: string) {
      if (!tutte.has(nome)) tutte.set(nome, new Map())
      const m = tutte.get(nome)!
      return {
        match: async (r: RequestInfo) => m.get(assoluto(r))?.clone(),
        put: async (r: RequestInfo, x: Response) => void m.set(assoluto(r), x),
        delete: async (r: RequestInfo) => m.delete(assoluto(r)),
        keys: async () => [...m.keys()].map((u) => new Request(u)),
      }
    },
    delete: async (nome: string) => tutte.delete(nome),
  }
}

if (inDemo) {
  const memoria = sessionStorage
  // l'unica cosa che si prende da quelli veri
  const tema = localStorage.getItem(TEMA)
  const cache = cacheFinta()
  const vera = window.fetch.bind(window)
  const github = creaGitHub(memoria)
  const rete = async (r: RequestInfo | URL, o?: RequestInit) => {
    const u = new URL(r instanceof Request ? r.url : r, location.href)
    if (u.origin === location.origin) return vera(r, o)
    return github.rispondi(u.href, o)
  }
  for (const [nome, value] of Object.entries({ localStorage: memoria, caches: cache, fetch: rete }))
    Object.defineProperty(window, nome, { value })
  if (localStorage !== memoria || (caches as unknown) !== cache || fetch !== rete) throw new Error('Demo non isolata')
  // seconda barriera, del browser: da questa pagina GitHub non si raggiunge. In sviluppo Vite usa un websocket
  const m = document.createElement('meta')
  m.httpEquiv = 'Content-Security-Policy'
  m.content = "connect-src 'self'" + (import.meta.env.DEV ? ' ws:' : '')
  document.head.append(m)
  // le modifiche fatte in un'altra scheda sono quelle della collezione vera
  addEventListener('storage', (e) => e.stopImmediatePropagation())
  document.title = 'Demo · Libreria'
  if (!memoria.getItem('demo')) {
    github.riempi()
    memoria.setItem('chiave', CHIAVE)
    if (tema) memoria.setItem(TEMA, tema)
    memoria.setItem('demo', '1')
  }
}

/** C'è se la demo è stata aperta dall'app: nella cronologia, prima, c'è la pagina da cui si è partiti. */
const DA_APP = 'demoDaApp'
/** Se il browser tiene in memoria la pagina che si lascia, tornandoci va ricaricata: nel frattempo i dati cambiano. */
const ricaricaTornando = () => addEventListener('pageshow', () => location.reload())

/** Sempre da capo. */
export function apriDemo() {
  sessionStorage.clear()
  sessionStorage.setItem(DA_APP, '1')
  ricaricaTornando()
  location.assign('?demo')
}
/** Si torna alla pagina da cui si è aperta, saltando quelle della demo: altrimenti "Indietro" la riaprirebbe. */
export function esciDallaDemo() {
  // quante pagine della demo ci sono prima di questa: lo scrive React Router
  const prima: unknown = history.state?.idx
  const daApp = sessionStorage.getItem(DA_APP)
  sessionStorage.clear()
  const esci = () => location.replace('./')
  if (!daApp || typeof prima !== 'number') return esci()
  ricaricaTornando()
  history.go(-prima - 1)
  // se nella cronologia non c'è nulla prima, non succede niente
  setTimeout(esci, 1500)
}
