import { beforeEach, expect, it, vi } from 'vitest'

let risposte: number[]
let inviati: string[]
let piena: boolean
beforeEach(() => {
  vi.resetModules()
  risposte = []
  inviati = []
  piena = false
  vi.stubGlobal('localStorage', { getItem: () => 'buona', setItem() {}, removeItem() {} })
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async () => undefined,
      put: async () => {
        if (piena) throw new DOMException('piena', 'QuotaExceededError')
      },
    }),
  })
  vi.stubGlobal('fetch', async (u: string, o: RequestInit = {}) => {
    if (o.method === 'PUT') inviati.push(u)
    return new Response('foto', { status: risposte.shift() ?? 200 })
  })
})
const servizio = () => import('../../src/services/copertine')
const foto = new Blob(['foto'])

it('se GitHub sta già scrivendo riprova, con lo stesso nome', async () => {
  risposte = [409, 409]
  await (await servizio()).inviaCopertina('manga', 'Alba', foto)
  expect(inviati).toHaveLength(3)
  expect(new Set(inviati).size).toBe(1)
})
it('un altro errore non si ripete', async () => {
  risposte = [500]
  await expect((await servizio()).inviaCopertina('manga', 'Alba', foto)).rejects.toThrow('Copertina non inviata (500)')
  expect(inviati).toHaveLength(1)
})
it('senza spazio sul dispositivo la foto si invia e si legge lo stesso', async () => {
  piena = true
  const { inviaCopertina, leggiCopertina } = await servizio()
  expect(await inviaCopertina('funko', 'Bardo', foto)).toMatch(/^bardo-\w+\.jpg$/)
  expect(await (await leggiCopertina('funko', 'x.jpg'))!.text()).toBe('foto')
})
