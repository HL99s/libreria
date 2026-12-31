import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apri, copia, expect, schede, test as base } from './base'

// Con un profilo normale: nelle finestre private, usate dalle altre prove, WebKit svuota la cache a ogni ricarica.
const test = base.extend({
  context: async ({ playwright, browserName, channel, baseURL, locale, viewport }, usa) => {
    // cartella dal percorso corto: su Windows, con uno lungo, Chrome non riesce a scrivere la cache
    const profilo = mkdtempSync(join(tmpdir(), 'libreria-'))
    const c = await playwright[browserName].launchPersistentContext(profilo, {
      channel,
      baseURL,
      locale,
      viewport,
      serviceWorkers: 'block',
    })
    await usa(c)
    await c.close()
    rmSync(profilo, { recursive: true, force: true, maxRetries: 5 })
  },
})

test('le copertine si scaricano una volta sola', async ({ page, github }) => {
  await apri(page)
  await expect(schede(page).locator('img')).toHaveCount(2)
  await page.reload()
  await expect(schede(page).locator('img')).toHaveCount(2)
  expect(github.scaricate).toBe(2)
  // senza copertina resta il disegno con il titolo
  await expect(schede(page).filter({ hasText: 'Bosco' }).locator('svg')).toHaveCount(1)
})

test('quelle che non si usano più si tolgono dal dispositivo', async ({ page, github }) => {
  const sulDispositivo = () =>
    page.evaluate(async () => {
      const c = await caches.open('copertine')
      return (await c.keys()).map((r) => r.url.split('/').at(-1)).sort()
    })
  await apri(page)
  await expect.poll(sulDispositivo).toEqual(['alba-a.jpg', 'eco-a.jpg'])
  github.altroDispositivo((d) => {
    d.serie.eco = { ...d.serie.eco, cop: 'eco-b.jpg', t: Date.now() }
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect.poll(sulDispositivo).toEqual(['alba-a.jpg', 'eco-b.jpg'])
  await expect(schede(page).locator('img')).toHaveCount(2)
})

test('le foto importate senza GitHub restano alla riapertura', async ({ page, github }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Importa una copia' }).click()
  const f = page.getByRole('dialog', { name: 'Importa una copia' })
  await f.locator('input[type=file]').setInputFiles(copia())
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  for (let i = 0; i < 2; i++) {
    await expect(schede(page).locator('img')).toHaveCount(2)
    // non solo presenti: si leggono davvero
    for (const img of await schede(page).locator('img').all())
      await expect.poll(() => img.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0)
    await page.reload()
  }
  expect(github.scaricate).toBe(0)
})
