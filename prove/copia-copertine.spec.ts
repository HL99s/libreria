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
  // senza copertina resta l'iniziale
  await expect(schede(page).filter({ hasText: 'Bosco' }).locator('[aria-hidden]').first()).toHaveText('B')
})
