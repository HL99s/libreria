import type { Page } from '@playwright/test'
import { aggiungiVolume, CHIAVE, collezione, expect, oggetti, schede, sincronizzata, test, vista } from './base'

// non con `apri`, che rimette la chiave a ogni ricarica
async function entra(page: Page) {
  await page.goto('/')
  await page.getByLabel('Chiave di accesso', { exact: true }).fill(CHIAVE)
  await page.getByRole('button', { name: 'Collega' }).click()
  await sincronizzata(page)
}
async function apriFinestra(page: Page) {
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Scollega questo browser' }).click()
  const f = page.getByRole('dialog')
  await expect(f).toBeVisible()
  return f
}
const rimasto = (page: Page) =>
  page.evaluate(async () => [
    ...['chiave', 'manga', 'oggetti', 'base', 'soloQui', 'daInviare'].filter((k) => localStorage.getItem(k) !== null),
    ...(await caches.keys()),
  ])

test('scollega e toglie tutto dal dispositivo, non da GitHub', async ({ page, github }) => {
  const tutto = { ...collezione(), oggetti: oggetti() }
  github.dati = tutto
  await entra(page)
  await expect(schede(page).locator('img')).toHaveCount(2)
  let f = await apriFinestra(page)
  await f.getByRole('button', { name: 'Annulla' }).click()
  await expect(f).toBeHidden()
  expect(await rimasto(page)).toEqual(expect.arrayContaining(['chiave', 'manga', 'oggetti', 'base', 'copertine']))

  f = await apriFinestra(page)
  await expect(f.getByRole('alert')).toBeEmpty()
  await f.getByRole('button', { name: 'Scollega', exact: true }).click()
  await expect(page.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  expect(await rimasto(page)).toEqual([])
  expect(github.scritture).toBe(0)
  expect(github.dati).toEqual(tutto)

  // da qui si prova senza dati veri, e il pulsante non c'è: la collezione sarebbe solo qui
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await expect(page.getByText('Questa collezione è vuota.')).toBeVisible()
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('button', { name: 'Collega GitHub' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Scollega questo browser' })).toHaveCount(0)
})

test('avvisa delle modifiche non inviate, finché non partono', async ({ page, github }) => {
  await entra(page)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await aggiungiVolume(page, 'alba', '7')
  const f = await apriFinestra(page)
  await expect(f.getByRole('alert')).toContainText('modifiche non ancora inviate')
  await expect(f.getByRole('button', { name: 'Scollega e perdi le modifiche' })).toBeVisible()
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione · modifiche da inviare')
  await page.waitForTimeout(400) // la fine dell'apertura
  const misura = await f.boundingBox()

  await page.unroute('https://api.github.com/**')
  await github.collega(page)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(f.getByRole('button', { name: 'Scollega', exact: true })).toBeVisible()
  await expect(f.getByRole('alert')).toBeEmpty()
  expect(await f.boundingBox()).toEqual(misura)
  expect(github.dati!.serie.alba.vol[7][0]).toBe(1)
})

test('scollega anche le altre schede del browser', async ({ page, context, github }) => {
  await entra(page)
  const altra = await context.newPage()
  await github.collega(altra)
  await altra.goto('/')
  await sincronizzata(altra)
  await (await apriFinestra(page)).getByRole('button', { name: 'Scollega', exact: true }).click()
  await expect(altra.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
  expect(await rimasto(altra)).toEqual([])
})

test("nell'app installata non parla di browser", async ({ page }) => {
  await page.addInitScript(() => {
    const vero = matchMedia.bind(window)
    window.matchMedia = (q) => (/standalone/.test(q) ? ({ matches: true } as MediaQueryList) : vero(q))
  })
  await entra(page)
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Scollega questa app' }).click()
  await expect(page.getByRole('dialog', { name: 'Scollega questa app' })).toContainText('Da questa app vengono tolte')
  await expect(page.getByText('questo browser')).toHaveCount(0)
})
