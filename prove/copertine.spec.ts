import { apri, expect, modificaSerie, schede, sincronizzata, test, vista } from './base'

test.beforeEach(({ page }) => apri(page))

test('si sostituiscono e si tolgono', async ({ page, github }) => {
  let f = await modificaSerie(page, 'eco')
  const file = f.locator('input[type=file]')
  const salva = f.getByRole('button', { name: 'Salva' })
  const eco = schede(page).filter({ hasText: 'Eco' }).locator('img')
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
  await vista(page, 'Collezione')
  // ridotta a 400 pixel
  await expect.poll(() => eco.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(400)
  await sincronizzata(page)
  expect(github.copertine).toEqual([github.dati!.serie.eco.cop])
  expect(github.dati!.serie.eco).not.toHaveProperty('copOr')

  f = await modificaSerie(page, 'eco')
  await f.getByRole('button', { name: 'Togli' }).click()
  await f.getByRole('button', { name: 'Salva' }).click()
  await vista(page, 'Collezione')
  await expect(eco).toHaveCount(0)
})

test('editore e data di aggiunta', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  await f.getByLabel('Editore').fill('Editore Tre')
  await f.getByRole('button', { name: 'Altri dettagli' }).click()
  await f.getByLabel('In libreria dal').fill('2020-05-01')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Manga · Editore Tre · in corso')).toBeVisible()
  await expect(page.getByText('1 maggio 2020')).toBeVisible()
})

test('non si salva mentre la foto è ancora in lettura', async ({ page, github }) => {
  const f = await modificaSerie(page, 'alba')
  await page.evaluate(() => {
    const vera = createImageBitmap
    window.createImageBitmap = async (x: ImageBitmapSource) => {
      await new Promise<void>((pronta) => addEventListener('leggi', () => pronta(), { once: true }))
      return vera(x)
    }
  })
  await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
  await f.getByLabel('Titolo', { exact: true }).press('Enter')
  await page.waitForTimeout(300)
  await expect(f).toBeVisible()
  await expect(f.getByRole('button', { name: 'Salva' })).toBeDisabled()
  await page.evaluate(() => dispatchEvent(new Event('leggi')))
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  expect(github.copertine).toHaveLength(1)
})
