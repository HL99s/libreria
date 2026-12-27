import { apri, CHIAVE, expect, schede, test } from './base'

test('rifiuta le chiavi sbagliate e ricorda quella buona', async ({ page }) => {
  await page.goto('/')
  const campo = page.getByLabel('Chiave di accesso')
  const errore = page.getByRole('alert')
  await campo.fill('con spazi')
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(errore).toContainText('caratteri non validi')
  await campo.fill('sbagliata')
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(errore).toContainText('non valida o scaduta')
  await campo.fill(CHIAVE)
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(schede(page)).toHaveCount(5)
  await page.reload()
  await expect(schede(page)).toHaveCount(5)
})

test('senza chiave funziona solo sul dispositivo', async ({ page, github }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Usa solo su questo dispositivo' }).click()
  await expect(page.locator('#stato')).toHaveText('Solo qui · Collega')
  await page.getByRole('button', { name: 'Aggiungi una serie' }).click()
  await page.getByRole('dialog').getByLabel('Titolo', { exact: true }).fill('Prova')
  await page.getByRole('button', { name: 'Salva' }).click()
  await page.reload()
  await expect(schede(page)).toHaveCount(1)
  expect(github.scritture).toBe(0)
})

test('la pagina non scorre di lato', async ({ page }) => {
  await apri(page)
  for (const v of ['Collezione', 'Da comprare', 'Riepilogo']) {
    await page.getByRole('navigation').getByRole('button', { name: v }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), v).toBeLessThanOrEqual(0)
  }
})
