import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { leggiZip } from '../leggiZip'
import { apri, CHIAVE, collezione, expect, oggetti, test, vista } from './base'

/** Con `condividi` si comporta come l'iPhone, altrimenti come il PC. */
const dispositivo = (page: Page, condividi: boolean) =>
  page.addInitScript((si) => {
    const vero = matchMedia.bind(window)
    window.matchMedia = (q) => (q === '(pointer: coarse)' ? ({ matches: si } as MediaQueryList) : vero(q))
  }, condividi)

async function apriFinestra(page: Page) {
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Esporta la collezione' }).click()
  const f = page.getByRole('dialog', { name: 'Esporta la collezione' })
  await expect(f).toBeVisible()
  return f
}
async function scaricato(page: Page, pulsante: string) {
  const attesa = page.waitForEvent('download')
  await page.getByRole('dialog').getByRole('button', { name: pulsante, exact: true }).click()
  const d = await attesa
  expect(d.suggestedFilename()).toMatch(/^libreria-\d{4}-\d\d-\d\d\.zip$/)
  const byte = readFileSync(await d.path())
  expect(byte.includes(CHIAVE)).toBe(false)
  return leggiZip(byte)
}

test('esporta la collezione con o senza le foto', async ({ page, github }) => {
  const tutto = { ...collezione(), oggetti: oggetti() }
  github.dati = tutto
  await dispositivo(page, false)
  await apri(page)
  let f = await apriFinestra(page)
  const con = await scaricato(page, 'Esporta')
  await expect(f).toBeHidden()
  const nomi = ['dati/manga.json', 'dati/novel.json', 'dati/funko.json', 'dati/lego.json']
  expect(con.map((x) => x.nome).sort()).toEqual(
    [...nomi, 'copertine/manga/alba-a.jpg', 'copertine/manga/eco-a.jpg'].sort(),
  )
  expect(con.find((x) => x.nome.endsWith('alba-a.jpg'))!.contenuto).toEqual(readFileSync('public/icona-192.png'))

  f = await apriFinestra(page)
  await f.getByRole('switch', { name: 'Comprendi le foto' }).click()
  const senza = await scaricato(page, 'Esporta')
  expect(senza.map((x) => x.nome)).toEqual(nomi)
  const letti = senza.map((x) => JSON.parse(x.contenuto.toString()))
  expect({ ...letti[0].serie, ...letti[1].serie }).toEqual(tutto.serie)
  expect({ ...letti[2].oggetti, ...letti[3].oggetti }).toEqual(tutto.oggetti)
  expect(github.scritture).toBe(0)
})

test('se una foto non si legge lo dice prima di salvare', async ({ page }) => {
  await dispositivo(page, false)
  await page.route('**/copertine/manga/eco-a.jpg', (r) => r.abort())
  await apri(page)
  const f = await apriFinestra(page)
  await f.getByRole('button', { name: 'Esporta', exact: true }).click()
  await expect(f.getByRole('status')).toContainText('Foto non disponibili: 1 su 2')
  const file = await scaricato(page, 'Salva lo stesso')
  expect(file.map((x) => x.nome)).toContain('copertine/manga/alba-a.jpg')
  expect(file.map((x) => x.nome)).not.toContain('copertine/manga/eco-a.jpg')
})

test('sul telefono passa da "Condividi", e se serve un altro tocco lo chiede', async ({ page }) => {
  await dispositivo(page, true)
  await page.addInitScript(() => {
    const condivisi: string[] = []
    let volte = 0
    Object.assign(window, { condivisi })
    navigator.canShare = () => true
    navigator.share = async (x) => {
      if (!volte++) throw new DOMException('serve un tocco', 'NotAllowedError')
      condivisi.push(x!.files![0].name)
    }
  })
  await apri(page)
  const f = await apriFinestra(page)
  await f.getByRole('button', { name: 'Esporta', exact: true }).click()
  await expect(f.getByRole('status')).toHaveText('Il file è pronto.')
  await f.getByRole('button', { name: 'Salva il file' }).click()
  await expect(f).toBeHidden()
  expect(await page.evaluate(() => (window as unknown as { condivisi: string[] }).condivisi)).toHaveLength(1)
})

test('senza GitHub non propone le foto, e senza collezione nemmeno di esportare', async ({ page }) => {
  await dispositivo(page, false)
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('heading', { name: 'Tema' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Esporta la collezione' })).toHaveCount(0)
  await page.evaluate((d) => localStorage.setItem('manga', JSON.stringify(d)), soloBosco())
  await page.reload()
  const f = await apriFinestra(page)
  await expect(f.getByRole('switch')).toHaveCount(0)
  expect((await scaricato(page, 'Esporta')).map((x) => x.nome)).toEqual(['dati/manga.json'])
})
function soloBosco() {
  const { bosco } = collezione().serie
  return { versione: 1, serie: { bosco } }
}

test('senza GitHub una foto che manca non si può riprovare', async ({ page }) => {
  await dispositivo(page, false)
  await page.addInitScript(
    (d) => {
      localStorage.setItem('soloQui', '1')
      localStorage.setItem('manga', JSON.stringify(d))
    },
    { versione: 1, serie: { alba: collezione().serie.alba } },
  )
  await page.goto('/')
  const f = await apriFinestra(page)
  await expect(f).not.toContainText('GitHub')
  await f.getByRole('button', { name: 'Esporta', exact: true }).click()
  await expect(f.getByRole('status')).toHaveText('Foto non disponibili: 1 su 1. Il file non le avrà.')
  await expect(f.getByRole('button', { name: 'Riprova' })).toHaveCount(0)
  expect((await scaricato(page, 'Salva lo stesso')).map((x) => x.nome)).toEqual(['dati/manga.json'])
})
