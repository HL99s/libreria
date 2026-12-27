import { expect, test as base } from '@playwright/test'

/** Ogni prova fallisce se la CSP blocca qualcosa, se c'è un errore JavaScript o se la pagina esce dal suo indirizzo. */
const test = base.extend<{ controlli: void }>({
  controlli: [
    async ({ page }, usa) => {
      const problemi: string[] = []
      page.on('pageerror', (e) => problemi.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') problemi.push(m.text())
      })
      page.on('request', (r) => {
        if (!r.url().startsWith('http://localhost:4181/')) problemi.push('richiesta a ' + r.url())
      })
      await page.goto('/prototipo.html')
      await usa()
      expect(problemi).toEqual([])
    },
    { auto: true },
  ],
})

test('la CSP è attiva e blocca gli stili in linea', async ({ browser }) => {
  const page = await browser.newPage()
  await page.goto('http://localhost:4181/prototipo.html')
  const bloccato = await page.evaluate(() => {
    const s = document.createElement('style')
    s.textContent = 'body { outline: 7px solid }'
    document.head.append(s)
    return getComputedStyle(document.body).outlineWidth !== '7px'
  })
  expect(bloccato).toBe(true)
  await page.close()
})

test('il tema arriva dal file CSS', async ({ page }) => {
  const b = page.getByRole('button', { name: 'Aggiungi serie' })
  await expect(b).toHaveCSS('background-color', 'rgb(15, 116, 75)')
})

test('un tocco segna un volume che manca, e si può annullare', async ({ page }) => {
  await page.getByRole('link', { name: /Drago di carta/ }).click()
  await page.getByRole('button', { name: 'Volume 3: manca, da comprare' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: Regular' })).toBeVisible()
  await expect(page.getByText('Hai 3 volumi su 5. Mancano 4-5.')).toBeVisible()
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: manca, da comprare' })).toBeVisible()
})

test('un volume posseduto apre le edizioni', async ({ page }) => {
  await page.getByRole('link', { name: /Drago di carta/ }).click()
  await page.getByRole('button', { name: 'Volume 1: Regular' }).click()
  const f = page.getByRole('dialog', { name: 'Volume 1' })
  await expect(f).toBeVisible()
  if (page.viewportSize()!.width < 800)
    expect(await f.evaluate((e) => e.clientHeight / innerHeight), 'il pannello lascia vedere la pagina').toBeLessThan(
      0.9,
    )
  const ho = f.getByRole('group', { name: "Ce l'ho" })
  await ho.getByText('Variant', { exact: true }).click()
  await ho.getByRole('textbox').fill('variant natale')
  await ho.getByRole('button', { name: 'Aggiungi' }).click()
  await f.getByRole('button', { name: 'Chiudi' }).click()
  await expect(f).toBeHidden()
  await expect(page.getByRole('button', { name: 'Volume 1: Regular, Variant, Variant Natale' })).toBeVisible()
})

test('segna più volumi in una volta', async ({ page }) => {
  await page.getByRole('link', { name: /Rotta per Saturno/ }).click()
  await page.getByRole('button', { name: 'Segna più volumi' }).click()
  await page.getByLabel('Al', { exact: true }).fill('12')
  await page.getByRole('button', { name: 'Segna', exact: true }).click()
  await expect(page.getByText('Hai 12 volumi su 15. Mancano 13-15.')).toBeVisible()
})

test('Indietro ritrova la ricerca e i filtri', async ({ page }) => {
  await page.getByText('Da completare', { exact: true }).click()
  await page.getByRole('searchbox').fill('editore tre')
  await expect(page.getByRole('status').filter({ hasText: '3 serie' })).toBeVisible()
  await page.getByRole('link', { name: /Luna park/ }).click()
  await expect(page.getByRole('heading', { name: 'Luna park' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('searchbox')).toHaveValue('editore tre')
  await expect(page.getByRole('status').filter({ hasText: '3 serie' })).toBeVisible()
})

test('modifica, aggiunge ed elimina una serie', async ({ page }) => {
  await page.getByRole('link', { name: /Cometa/ }).click()
  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog')
  await expect(f).toBeVisible()
  await expect(f.getByLabel('Titolo', { exact: true })).toHaveValue('Cometa')
  await f.getByText('Manga', { exact: true }).click()
  await f.getByRole('button', { name: 'Altri dettagli' }).click()
  await f.getByLabel('Extra').fill('Artbook')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Manga · Editore Due · in corso')).toBeVisible()
  await expect(page.getByText('Artbook')).toBeVisible()

  await page.getByRole('button', { name: 'Modifica' }).click()
  await f.getByRole('button', { name: 'Elimina serie' }).click()
  await expect(page.getByRole('status').filter({ hasText: '13 serie' })).toBeVisible()

  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  await f.getByLabel('Titolo', { exact: true }).fill('Zenit')
  await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Zenit' })).toBeVisible()
  await page.getByRole('button', { name: 'Aggiungi il volume 1' }).click()
  await expect(page.getByText('Hai 1 volume.')).toBeVisible()
})

test('la pagina non scorre di lato', async ({ page }) => {
  for (const a of ['#/', '#/serie/isola', '#/serie/faro']) {
    await page.goto('/prototipo.html' + a)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
})
