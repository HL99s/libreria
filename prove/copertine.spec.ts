import { apri, apriSerie, cerca, expect, modificaSerie, schede, sincronizzata, test } from './base'

test.beforeEach(({ page }) => apri(page))

test('si scaricano una volta sola', async ({ page, github }) => {
  await expect(schede(page).locator('img')).toHaveCount(2)
  await page.reload()
  await expect(schede(page).locator('img')).toHaveCount(2)
  expect(github.scaricate).toBe(2)
  await expect(schede(page).filter({ hasText: 'Bosco' }).locator('[aria-hidden]').first()).toHaveText('B')
})

test('si sostituiscono e si tolgono', async ({ page, github }) => {
  let f = await modificaSerie(page, 'eco')
  const file = page.locator('#file')
  const salva = f.getByRole('button', { name: 'Salva' })
  await expect(f).toContainText("È quella dell'edizione originale")
  await file.setInputFiles({ name: 'rotta.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') })
  await expect(f.getByRole('alert')).toHaveText('Non riesco a leggere questa immagine.')
  await file.setInputFiles('public/icona-512.png')
  await expect(f).not.toContainText("È quella dell'edizione originale")

  github.guastoCopertine = 500
  await salva.click()
  await expect(f.getByRole('alert')).toContainText('Copertina non inviata (500)')
  github.guastoCopertine = 0
  await salva.click()
  await expect(f).toBeHidden()
  await cerca(page, 'eco')
  // ridotta a 400 pixel
  await expect.poll(() => schede(page).locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(400)
  await sincronizzata(page)
  expect(github.copertine).toEqual([github.dati!.serie.eco.cop])
  expect(github.dati!.serie.eco).not.toHaveProperty('copOr')

  f = await modificaSerie(page, 'eco')
  await f.getByRole('button', { name: 'Togli' }).click()
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(schede(page).locator('img')).toHaveCount(0)
})

test('editore e data di aggiunta', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  await f.getByLabel('Editore').fill('Editore Tre')
  await f.getByLabel('In libreria dal').fill('2020-05-01')
  await f.getByRole('button', { name: 'Salva' }).click()
  await apriSerie(page, 'alba')
  await expect(schede(page)).toContainText('Editore Tre · in libreria dal 1 maggio 2020')
})
