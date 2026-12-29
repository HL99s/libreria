import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apri, expect, schede, test as base } from './base'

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
