import {
  apri,
  apriSerie,
  collezioneAperta,
  expect,
  modificaSerie,
  oggetti,
  schede,
  sincronizzata,
  test,
  vista,
} from './base'

test.beforeEach(({ page }) => apri(page))

test('si sostituiscono e si tolgono', async ({ page, github }) => {
  let f = await modificaSerie(page, 'eco')
  const file = f.locator('input[type=file]')
  const salva = f.getByRole('button', { name: 'Salva' })
  const eco = schede(page).filter({ hasText: 'Eco' }).locator('img')
  await expect(f).toContainText("È quella dell'edizione originale")
  await file.setInputFiles({ name: 'rotta.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') })
  await expect(f.getByRole('alert')).toHaveText('Non riesco a leggere questa immagine.')
  const grande = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 1000
    c.height = 1500
    c.getContext('2d')!.fillRect(0, 0, 500, 500)
    return c.toDataURL('image/png').split(',')[1]
  })
  await file.setInputFiles({ name: 'grande.png', mimeType: 'image/png', buffer: Buffer.from(grande, 'base64') })
  await expect(f).not.toContainText("È quella dell'edizione originale")

  github.guastoCopertine = 500
  await salva.click()
  await expect(f.getByRole('alert')).toContainText('Copertina non inviata (500)')
  github.guastoCopertine = 0
  await salva.click()
  await expect(f).toBeHidden()
  await vista(page, 'Collezione')
  // ridotta a 800 pixel
  await expect.poll(() => eco.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(800)
  await sincronizzata(page)
  expect(github.copertine).toEqual(['manga/' + github.dati!.serie.eco.cop])
  expect(github.copertine[0]).toMatch(/^manga\/eco-\w+\.jpg$/)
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
  await f.getByLabel('Nella collezione dal').fill('2020-05-01')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Manga · Editore Tre')).toBeVisible()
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

test('toccando la foto si apre a tutto schermo', async ({ page }) => {
  await apriSerie(page, 'alba')
  const apre = page.getByRole('button', { name: "Ingrandisci la foto di Alba d'acciaio" })
  const grande = page.getByRole('dialog', { name: "Foto di Alba d'acciaio" })
  const piccola = (await apre.locator('img').boundingBox())!
  const apri = async () => {
    await apre.click()
    await expect(grande.locator('img')).toBeInViewport({ ratio: 1 })
  }
  await apri()
  await expect.poll(async () => (await grande.locator('img').boundingBox())!.width).toBeGreaterThan(piccola.width * 1.5)
  // si chiude toccando la foto, con Esc e con "Indietro", restando nella pagina
  await grande.locator('img').click()
  await expect(grande).toBeHidden()
  await apri()
  await page.keyboard.press('Escape')
  await expect(grande).toBeHidden()
  await apri()
  await page.goBack()
  await expect(grande).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: "Alba d'acciaio" })).toBeVisible()
})

test('il disegno di chi non ha una foto non si ingrandisce', async ({ page }) => {
  await apriSerie(page, 'bosco')
  await expect(page.getByRole('button', { name: /^Ingrandisci/ })).toHaveCount(0)
})

test('si ingrandiscono anche Funko e LEGO', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    const { bardo, gru } = oggetti()
    d.oggetti = { bardo: { ...bardo, cop: 'bardo-a.jpg' }, gru: { ...gru, cop: 'gru-a.jpg' } }
  })
  for (const [collezione, nome] of [
    ['Funko Pop', 'Bardo'],
    ['LEGO', 'Gru'],
  ]) {
    await collezioneAperta(page, collezione)
    await page.getByRole('link', { name: nome }).click()
    await page.getByRole('button', { name: `Ingrandisci la foto di ${nome}` }).click()
    const grande = page.getByRole('dialog', { name: `Foto di ${nome}` })
    await expect(grande.locator('img')).toBeInViewport({ ratio: 1 })
    await grande.getByRole('button', { name: 'Chiudi' }).click()
    await expect(grande).toBeHidden()
  }
})

test("scegliendo la foto sbagliata si rimette quella di prima, e l'errore non resta sotto i pulsanti", async ({
  page,
  github,
}) => {
  const f = await modificaSerie(page, 'alba')
  await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
  github.guastoCopertine = 500
  const salva = f.getByRole('button', { name: 'Salva' })
  await salva.click()
  const errore = f.getByText(/rinuncia alla copertina nuova e salva il resto/)
  await expect(errore).toBeInViewport({ ratio: 0.99 }) // WebKit arrotonda
  // ciò che si vede in quel punto è l'errore, non qualcosa che lo copre
  expect(
    await errore.evaluate((e) => {
      const { x, y, width, height } = e.getBoundingClientRect()
      return e.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    }),
  ).toBe(true)
  await f.getByRole('button', { name: 'Rimetti quella di prima' }).click()
  await expect(errore).toBeHidden()
  await f.getByLabel('Editore').fill('Editore Tre')
  await salva.click()
  await expect(f).toBeHidden()
  await sincronizzata(page)
  expect(github.dati.serie.alba).toMatchObject({ cop: 'alba-a.jpg', editore: 'Editore Tre' })
  expect(github.copertine).toEqual([])
})

test('mentre la foto è in invio i campi non si possono cambiare', async ({ page, github }) => {
  let via = () => {}
  const attesa = new Promise<void>((f) => (via = f))
  await page.route('https://api.github.com/**/copertine/**', async (r) => {
    if (r.request().method() === 'PUT') await attesa
    await r.fallback()
  })
  const f = await modificaSerie(page, 'alba')
  const editore = f.getByLabel('Editore')
  await editore.fill('Editore Tre')
  await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
  await expect(f.getByRole('button', { name: 'Rimetti' })).toBeEnabled()
  const prima = await editore.boundingBox()
  // non `click()`, che prima fa scorrere il modulo
  await f.getByRole('button', { name: 'Salva' }).dispatchEvent('click')
  await expect(editore).toBeDisabled()
  await expect(f.getByRole('button', { name: 'Rimetti' })).toBeDisabled()
  expect(await editore.boundingBox()).toEqual(prima)
  via()
  await expect(f).toBeHidden()
  await sincronizzata(page)
  expect(github.dati.serie.alba.editore).toBe('Editore Tre')
})

test('lo sfondo trasparente di una foto diventa bianco', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  const trasparente = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 50
    c.getContext('2d')!.fillRect(20, 20, 10, 10)
    return c.toDataURL('image/png').split(',')[1]
  })
  await f
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(trasparente, 'base64') })
  await expect(f.getByRole('button', { name: 'Rimetti' })).toBeVisible()
  const angolo = await f.locator('img').evaluate(async (i: HTMLImageElement) => {
    await i.decode()
    const c = document.createElement('canvas')
    const x = c.getContext('2d')!
    x.drawImage(i, 0, 0)
    return [...x.getImageData(2, 2, 1, 1).data]
  })
  expect(Math.min(...angolo)).toBeGreaterThan(250)
})

test('nelle date non si può scrivere un anno di cinque cifre', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  await expect(f.getByLabel('Nella collezione dal')).toHaveAttribute('max', '9999-12-31')
})
