import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Dati, Oggetto, Serie } from '../../src/domain/tipi'

// GitHub finto, con lo sha che cambia a ogni scrittura. `file` è dati/manga.json, gli altri sono a parte
let file: string | null
let altri: Record<string, { content: string; sha: string }>
/** File scritti, in ordine. */
let scritti: string[]
let sha: number
let scritture: number
let primaDelPut: (() => void) | null
/** Il file di cui la scrittura non riesce. */
let rifiutato: string
let codice: number
let intestazioni: Record<string, string>
let appesa: boolean
const memoria = new Map<string, string>()

const serie = (vol: Serie['vol']): Serie => ({
  titolo: 'Prova',
  conclusa: false,
  eliminata: false,
  t: 1,
  vol,
})
const inFile = (d: unknown) => Buffer.from(typeof d === 'string' ? d : JSON.stringify(d)).toString('base64')
const remoto = (): Dati => JSON.parse(Buffer.from(file!, 'base64').toString())
const risposta = (status: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status })

beforeEach(() => {
  vi.resetModules()
  memoria.clear()
  memoria.set('chiave', 'buona')
  file = null
  altri = {}
  scritti = []
  sha = 1
  scritture = 0
  primaDelPut = null
  rifiutato = ''
  codice = 0
  intestazioni = {}
  appesa = false
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => void memoria.set(k, v),
    removeItem: (k: string) => void memoria.delete(k),
  })
  vi.stubGlobal('fetch', async (url: string, o: RequestInit = {}) => {
    if (appesa) return new Promise((_, no) => o.signal?.addEventListener('abort', () => no(o.signal!.reason)))
    if (codice) return new Response('{}', { status: codice, headers: intestazioni })
    const nome = url.split('/contents/')[1]
    if (o.method === 'PUT' && nome === rifiutato) throw new TypeError('Failed to fetch')
    if (o.method === 'PUT') scritti.push(nome)
    if (nome !== 'dati/manga.json') {
      if (o.method !== 'PUT') return altri[nome] ? risposta(200, altri[nome]) : risposta(404)
      const d = JSON.parse(String(o.body))
      if (d.sha !== altri[nome]?.sha) return risposta(409)
      altri[nome] = { content: d.content, sha: d.sha + '+' }
      return risposta(200)
    }
    if (o.method !== 'PUT') return file ? risposta(200, { sha: String(sha), content: file }) : risposta(404)
    primaDelPut?.()
    primaDelPut = null
    const d = JSON.parse(String(o.body))
    if (file && d.sha !== String(sha)) return risposta(409)
    file = d.content
    sha++
    scritture++
    return risposta(200)
  })
})

async function avvia(locale?: Dati) {
  if (locale) memoria.set('manga', JSON.stringify(locale))
  const { dati } = await import('../../src/services/archivio')
  const s = await import('../../src/services/sincronizza')
  await s.sincronizza()
  return { dati, stato: s.stato.get() }
}
const d = (vol: Serie['vol']): Dati => ({ versione: 1, serie: { a: serie(vol) } })

describe('sincronizzazione', () => {
  it('crea il file la prima volta', async () => {
    expect((await avvia(d({ 1: [1, 1] }))).stato).toBe('Sincronizzato')
    expect(remoto().serie.a.vol).toEqual({ 1: [1, 1] })
  })
  it('non scrive se non è cambiato nulla', async () => {
    file = inFile(d({ 1: [1, 1] }))
    const { dati, stato } = await avvia()
    expect([stato, scritture, dati.get().serie.a.vol]).toEqual(['Sincronizzato', 0, { 1: [1, 1] }])
  })
  it('se un altro dispositivo scrive nel frattempo tiene entrambe le modifiche', async () => {
    file = inFile(d({}))
    primaDelPut = () => {
      file = inFile(d({ 2: [1, 9] }))
      sha++
    }
    const { dati, stato } = await avvia(d({ 1: [1, 8] }))
    expect(stato).toBe('Sincronizzato')
    expect(remoto().serie.a.vol).toEqual({ 1: [1, 8], 2: [1, 9] })
    expect(dati.get()).toEqual(remoto())
  })
  it('due dispositivi che cambiano campi diversi della stessa scheda li tengono entrambi', async () => {
    file = inFile(d({}))
    await avvia()
    const { cambia } = await import('../../src/services/modifiche')
    const { sincronizza } = await import('../../src/services/sincronizza')
    const { dati } = await import('../../src/services/archivio')
    // l'altro invia per primo; la seconda volta scrive proprio mentre questo invia
    for (const [titolo, editore, durante] of [
      ['Nuovo', 'Uno', false],
      ['Nuovissimo', 'Due', true],
    ] as const) {
      const altrove = () => {
        const r = remoto()
        r.serie.a = { ...r.serie.a, titolo, t: r.serie.a.t + 1 }
        file = inFile(r)
        sha++
      }
      if (durante) primaDelPut = altrove
      else altrove()
      cambia('a', (s) => ({ ...s, editore, t: s.t + 5 }))
      await sincronizza()
      expect(remoto().serie.a).toMatchObject({ titolo, editore })
      expect(dati.get()).toEqual(remoto())
    }
    // niente rimbalzi: tutto è già uguale
    const n = scritture
    await sincronizza()
    expect(scritture).toBe(n)
  })
  it('dopo un invio riuscito a metà, ciò che si cambia di nuovo non torna indietro', async () => {
    const bardo: Oggetto = { tipo: 'funko', nome: 'Bardo', eliminato: false, t: 1 }
    file = inFile(d({}))
    altri['dati/funko.json'] = { content: inFile({ versione: 1, oggetti: { bardo } }), sha: 'x' }
    const { dati } = await avvia()
    const { cambia, cambiaOggetti } = await import('../../src/services/modifiche')
    const { sincronizza, stato } = await import('../../src/services/sincronizza')
    cambia('a', (s) => ({ ...s, editore: 'Uno', t: 10 }))
    cambiaOggetti((o) => ({ bardo: { ...o.bardo, note: 'Nuova', t: 10 } }))
    rifiutato = 'dati/funko.json'
    await sincronizza()
    expect(stato.get()).toContain('Nessuna connessione')
    expect(remoto().serie.a.editore).toBe('Uno')

    cambia('a', (s) => ({ ...s, editore: 'Due', t: 20 }))
    // intanto un altro dispositivo cambia un altro campo della stessa serie
    const r = remoto()
    file = inFile({ ...r, serie: { a: { ...r.serie.a, titolo: 'Altrove', t: 30 } } })
    sha++
    rifiutato = ''
    await sincronizza()
    expect(stato.get()).toBe('Sincronizzato')
    expect(remoto().serie.a).toMatchObject({ titolo: 'Altrove', editore: 'Due' })
    expect(dati.get().serie.a).toEqual(remoto().serie.a)
    expect(dati.get().oggetti!.bardo.note).toBe('Nuova')
  })
  it("se la chiave perde per un po' il repository, poi restano le modifiche di entrambi", async () => {
    file = inFile(d({}))
    const { dati } = await avvia()
    const { cambia } = await import('../../src/services/modifiche')
    const { sincronizza, stato } = await import('../../src/services/sincronizza')
    cambia('a', (s) => ({ ...s, editore: 'Uno', t: 10 }))
    codice = 404
    await sincronizza()
    expect(stato.get()).toContain('La chiave non ha accesso')
    codice = 0
    const r = remoto()
    file = inFile({ ...r, serie: { a: { ...r.serie.a, titolo: 'Altrove', t: 30 } } })
    sha++
    await sincronizza()
    expect(remoto().serie.a).toMatchObject({ titolo: 'Altrove', editore: 'Uno' })
    expect(dati.get()).toEqual(remoto())
  })
  it('con la memoria piena una modifica non resta a metà, e lo si dice', async () => {
    file = inFile(d({}))
    const { dati } = await avvia(d({}))
    const { cambiaOggetti, nonSalvata } = await import('../../src/services/modifiche')
    const { daInviare } = await import('../../src/services/dispositivo')
    const { sincronizza, stato } = await import('../../src/services/sincronizza')
    const prima = [dati.get(), new Map(memoria)]
    const piena = (quale: string) =>
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => memoria.get(k) ?? null,
        setItem: (k: string, v: string) => {
          if (k === quale) throw new DOMException('piena', 'QuotaExceededError')
          memoria.set(k, v)
        },
        removeItem: (k: string) => void memoria.delete(k),
      })
    piena('oggetti')
    const bardo: Oggetto = { tipo: 'funko', nome: 'Bardo', eliminato: false, t: 1 }
    expect(() => cambiaOggetti(() => ({ bardo }))).toThrow('piena')
    expect([dati.get(), memoria]).toEqual(prima)
    expect([nonSalvata.get(), daInviare.get()]).toEqual([true, false])
    // anche ciò che arriva da GitHub
    piena('manga')
    file = inFile(d({ 1: [1, 1] }))
    sha++
    await sincronizza()
    expect(stato.get()).toBe('Memoria piena: le novità da GitHub non ci stanno')
    expect(dati.get()).toEqual(prima[0])
  })
  it.each([
    ['dati/manga.json', { versione: 1, serie: { a: { ...serie({}), titolo: null } } }],
    ['dati/novel.json', { versione: 1, serie: { a: { ...serie({}), vol: { 1: 1 } } } }],
    ['dati/funko.json', { versione: 1, oggetti: { f: { tipo: 'funko', eliminato: false, t: 1 } } }],
  ])("una voce rovinata in %s non entra nell'app", async (nome, contenuto) => {
    file = inFile(d({}))
    if (nome === 'dati/manga.json') file = inFile(contenuto)
    else altri[nome] = { content: inFile(contenuto), sha: 'x' }
    const { dati, stato } = await avvia(d({ 1: [1, 1] }))
    expect(stato).toBe('File dei dati illeggibile')
    expect([scritti, dati.get()]).toEqual([[], d({ 1: [1, 1] })])
  })
  it("un valore strano che l'app accetta non ferma la sincronizzazione", async () => {
    file = inFile({ versione: 1, serie: { a: { ...serie({ 1000: [1, 1] }), aggiunta: '20266-01-01' } } })
    expect((await avvia()).stato).toBe('Sincronizzato')
  })
  it('ogni collezione va nel suo file', async () => {
    const cometa = { ...serie({ 1: [1, 1] }), titolo: 'Cometa (novel)' }
    file = inFile({ versione: 1, serie: { a: serie({}), cometa } })
    const faro: Oggetto = { tipo: 'lego', nome: 'Faro', eliminato: false, t: 1 }
    memoria.set('oggetti', JSON.stringify({ faro }))
    const { dati, stato } = await avvia()
    expect(stato).toBe('Sincronizzato')
    expect(scritti).toEqual(['dati/manga.json', 'dati/novel.json', 'dati/lego.json'])
    const leggi = (nome: string) => JSON.parse(Buffer.from(altri[nome].content, 'base64').toString())
    expect(Object.keys(remoto().serie)).toEqual(['a'])
    expect(leggi('dati/novel.json')).toEqual({ versione: 1, serie: { cometa } })
    expect(leggi('dati/lego.json')).toEqual({ versione: 1, oggetti: { faro } })
    expect(dati.get()).toEqual({ versione: 1, serie: { a: serie({}), cometa }, oggetti: { faro } })
    // la volta dopo non c'è più niente da scrivere
    scritti = []
    expect([(await avvia()).stato, scritti]).toEqual(['Sincronizzato', []])
  })
  it('un file illeggibile ferma anche gli altri', async () => {
    file = inFile(d({}))
    altri['dati/funko.json'] = { content: inFile('{"versione":1}'), sha: 'x' }
    expect((await avvia(d({ 1: [1, 1] }))).stato).toBe('File dei dati illeggibile')
    expect(scritti).toEqual([])
  })
  it('non sovrascrive un file illeggibile', async () => {
    file = inFile('{rotto')
    expect((await avvia(d({ 1: [1, 1] }))).stato).toBe('File dei dati illeggibile')
    expect(scritture).toBe(0)
  })
  it('una richiesta senza risposta non blocca le successive', async () => {
    const vero = AbortSignal.timeout.bind(AbortSignal)
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => vero(20))
    appesa = true
    expect((await avvia(d({ 1: [1, 1] }))).stato).toBe('Nessuna connessione')
    appesa = false
    expect((await avvia()).stato).toBe('Sincronizzato')
  }, 1000)
  it("l'errore resta mentre si ritenta e sparisce quando riesce", async () => {
    codice = 500
    await avvia(d({ 1: [1, 1] }))
    const { problema, sincronizza } = await import('../../src/services/sincronizza')
    const visti: string[] = []
    problema.ascolta(() => visti.push(problema.get()))
    await sincronizza()
    expect(visti).toEqual([])
    codice = 0
    await sincronizza()
    expect(visti).toEqual([''])
  })
  it("con la rete debole ritenta l'invio da sola, solo se c'è qualcosa da inviare", async () => {
    vi.useFakeTimers()
    try {
      const vera = fetch
      const debole = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
      vi.stubGlobal('fetch', debole)
      expect((await avvia(d({ 1: [1, 1] }))).stato).toBe('Nessuna connessione')
      await vi.advanceTimersByTimeAsync(120_000)
      expect(debole).toHaveBeenCalledTimes(4) // un file per collezione
      const { daInviare } = await import('../../src/services/dispositivo')
      const { sincronizza, stato } = await import('../../src/services/sincronizza')
      daInviare.set(true)
      await sincronizza()
      await vi.advanceTimersByTimeAsync(60_000)
      expect(debole).toHaveBeenCalledTimes(12)
      vi.stubGlobal('fetch', vera)
      await vi.advanceTimersByTimeAsync(60_000)
      expect([stato.get(), daInviare.get(), scritture]).toEqual(['Sincronizzato', false, 1])
    } finally {
      vi.useRealTimers()
    }
  })
  it('distingue il limite temporaneo dai permessi mancanti', async () => {
    codice = 403
    intestazioni = { 'retry-after': '60' }
    expect((await avvia(d({}))).stato).toBe('Troppe richieste, riprova più tardi')
    intestazioni = {}
    expect((await avvia(d({}))).stato).toBe('La chiave non ha il permesso di scrittura')
  })
  it('segnala chiave scaduta e modifiche in sospeso', async () => {
    codice = 401
    memoria.set('daInviare', '1')
    expect((await avvia(d({}))).stato).toBe('Chiave non valida o scaduta · modifiche da inviare')
    expect(memoria.get('daInviare')).toBe('1')
  })
  it("se si scollega durante l'attesa non riscrive la collezione sul dispositivo", async () => {
    file = inFile(d({ 1: [1, 1] }))
    const vera = fetch
    vi.stubGlobal('fetch', async (u: string, o: RequestInit) => {
      memoria.delete('chiave')
      return vera(u, o)
    })
    expect((await avvia()).stato).toBe('Senza GitHub')
    expect(memoria.has('manga')).toBe(false)
  })
})
