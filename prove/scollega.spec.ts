import type { Page } from '@playwright/test'
import { apriSerie, CHIAVE, collezione, expect, schede, sincronizzata, test, vista } from './base'

// non con `apri`, che rimette la chiave a ogni ricarica
async function entra(page: Page) {
  await page.goto('/')
  await page.getByLabel('Chiave di accesso').fill(CHIAVE)
  await page.getByRole('button', { name: 'Collega' }).click()
  await sincronizzata(page)
}
async function apriFinestra(page: Page) {
  await vista(page, 'Riepilogo')
  await page.getByRole('button', { name: 'Scollega questo dispositivo' }).click()
  const f = page.getByRole('dialog')
  await expect(f).toBeVisible()
  return f
}
const rimasto = (page: Page) =>
  page.evaluate(async () => [
    ...['chiave', 'manga', 'soloQui', 'daInviare'].filter((k) => localStorage.getItem(k) !== null),
    ...(await caches.keys()),
  ])

test('scollega e toglie tutto dal dispositivo, non da GitHub', async ({ page, github }) => {
  await entra(page)
  await expect(schede(page).locator('img')).toHaveCount(2)
  let f = await apriFinestra(page)
  await f.getByRole('button', { name: 'Annulla' }).click()
  await expect(f).toBeHidden()
  expect(await rimasto(page)).toEqual(expect.arrayContaining(['chiave', 'manga', 'copertine']))

  f = await apriFinestra(page)
  await expect(f.getByRole('alert')).toBeEmpty()
  await f.getByRole('button', { name: 'Scollega', exact: true }).click()
  await expect(page.getByLabel('Chiave di accesso')).toBeVisible()
  expect(await rimasto(page)).toEqual([])
  expect(github.scritture).toBe(0)
  expect(github.dati).toEqual(collezione())

  // da qui si prova senza dati veri, e il pulsante non c'è: la collezione sarebbe solo qui
  await page.getByRole('button', { name: 'Usa solo su questo dispositivo' }).click()
  await expect(schede(page)).toHaveCount(0)
  await vista(page, 'Riepilogo')
  await expect(page.getByText('volumi diversi')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Scollega questo dispositivo' })).toHaveCount(0)
})

test('avvisa delle modifiche non inviate, finché non partono', async ({ page, github }) => {
  await entra(page)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  await page.getByLabel('Volume numero').fill('7')
  await page.getByRole('dialog').getByRole('button', { name: 'Salva' }).click()
  const f = await apriFinestra(page)
  await expect(f.getByRole('alert')).toContainText('modifiche non ancora inviate')
  await expect(f.getByRole('button', { name: 'Scollega e perdi le modifiche' })).toBeVisible()
  await expect(page.locator('#stato')).toHaveText('Senza rete · da inviare')

  await page.unroute('https://api.github.com/**')
  await github.collega(page)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(f.getByRole('button', { name: 'Scollega', exact: true })).toBeVisible()
  await expect(f.getByRole('alert')).toBeEmpty()
  expect(github.dati!.serie.alba.vol[7][0]).toBe(1)
})

test("scollega anche le altre schede del browser", async ({ page, context, github }) => {
  await entra(page)
  const altra = await context.newPage()
  await github.collega(altra)
  await altra.goto('/')
  await sincronizzata(altra)
  await (await apriFinestra(page)).getByRole('button', { name: 'Scollega', exact: true }).click()
  await expect(altra.getByLabel('Chiave di accesso')).toBeVisible()
  expect(await rimasto(altra)).toEqual([])
})
