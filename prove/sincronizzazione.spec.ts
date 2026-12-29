import { aggiungiVolume, apri, collezione, expect, modificaSerie, sincronizzata, test, vista } from './base'

test('unisce le modifiche di due dispositivi', async ({ page, github }) => {
  await apri(page)
  github.primaDiScrivere = () =>
    github.altroDispositivo((d) => {
      d.serie.alba.vol[8] = [1, Date.now()]
    })
  await aggiungiVolume(page, 'alba', '7')
  await expect(page.getByRole('button', { name: 'Volume 8: Regular' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('button', { name: 'Volume 7: Regular' })).toBeVisible()
  await sincronizzata(page)
  expect(Object.keys(github.dati!.serie.alba.vol)).toEqual(['1', '2', '3', '4', '7', '8'])
})

test('una scheda aperta non annulla ciò che arriva da un altro dispositivo', async ({ page, github }) => {
  await apri(page)
  const arriva = async (n: number) => {
    github.altroDispositivo((d) => {
      d.serie.alba.vol[n] = [1, Date.now()]
      d.serie.alba.ed = { ...d.serie.alba.ed, [`1|Limited ${n}`]: [1, Date.now()] }
    })
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await expect(page.getByText(n === 8 ? 'Hai 6 volumi' : 'Hai 8 volumi')).toBeVisible()
    await sincronizzata(page)
  }
  const f = await modificaSerie(page, 'alba')
  await arriva(8)
  await f.getByLabel('Editore').fill('Editore Tre')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Manga · Editore Tre')).toBeVisible()
  await expect(page.getByText('Hai 6 volumi')).toBeVisible()

  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await arriva(10)
  await page.getByRole('button', { name: 'Togli Regular dalla collezione' }).click()
  await expect(page.getByRole('button', { name: 'Volume 1: Limited 10, Limited 8' })).toBeVisible()
})

test('due schede del browser non si sovrascrivono', async ({ page, context }) => {
  await context.addInitScript((d) => {
    localStorage.setItem('soloQui', '1')
    if (!localStorage.getItem('manga')) localStorage.setItem('manga', d)
  }, JSON.stringify(collezione()))
  const altra = await context.newPage()
  await page.goto('/')
  await altra.goto('/#/serie/alba')
  await aggiungiVolume(page, 'alba', '6')
  await expect(altra.getByRole('button', { name: 'Volume 6: Regular' })).toBeVisible()
  await aggiungiVolume(altra, 'alba', '8')
  await expect(page.getByRole('button', { name: 'Volume 6: Regular' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Volume 8: Regular' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Volume 6: Regular' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Volume 8: Regular' })).toBeVisible()
})

test('senza rete conserva la modifica e la invia dopo', async ({ page, github, context }) => {
  await apri(page)
  await context.setOffline(true)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await aggiungiVolume(page, 'alba', '7')
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione · modifiche da inviare', { timeout: 10_000 })
  await page.unroute('https://api.github.com/**')
  await github.collega(page)
  await context.setOffline(false)
  await sincronizzata(page)
  expect(github.dati!.serie.alba.vol[7][0]).toBe(1)
})

test("senza rete l'avviso non sposta la pagina", async ({ page, context }) => {
  await apri(page)
  await vista(page, 'Da comprare')
  const titolo = page.getByRole('heading', { name: 'Da comprare' })
  const prima = await titolo.boundingBox()
  await context.setOffline(true)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await page.getByRole('button', { name: 'Segna come comprato: volume 2 Regular' }).first().click()
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione · modifiche da inviare', { timeout: 10_000 })
  if (page.viewportSize()!.width < 800)
    await expect(page.getByRole('status').filter({ hasText: 'Nessuna connessione' })).toBeVisible()
  expect(await titolo.boundingBox()).toEqual(prima)
})

test("l'edizione salvata col nome di prima si vede ancora, da GitHub e dal dispositivo", async ({ page, github }) => {
  const vecchio = (nome: string, variante: string) => ({ tipo: 'funko', nome, variante, eliminato: false, t: 5 })
  github.scrivi('funko.json', { versione: 1, oggetti: { astro: vecchio('Astronauta', 'Chase') } })
  await apri(page)
  await page.goto('/#/funko')
  await expect(page.getByText('Chase')).toBeVisible()
  expect(github.scritture).toBe(0) // la sola conversione non riscrive il file

  await page.evaluate((o) => localStorage.setItem('oggetti', JSON.stringify({ bardo: o })), vecchio('Bardo', 'Deluxe'))
  await page.reload()
  await expect(page.getByText('Deluxe')).toBeVisible()
  await sincronizzata(page)
  const { oggetti } = JSON.parse(github.file['funko.json'].testo)
  expect(oggetti.bardo).toEqual({ tipo: 'funko', nome: 'Bardo', edizione: 'Deluxe', eliminato: false, t: 5 })
})

test('non sovrascrive un file rovinato', async ({ page, github }) => {
  github.scrivi('novel.json', '{rotto')
  await page.addInitScript(() => localStorage.setItem('chiave', 'chiave_buona'))
  await page.goto('/')
  await expect(page.locator('#stato')).toHaveText('File dei dati illeggibile')
  if (page.viewportSize()!.width < 800)
    await expect(page.getByRole('status').filter({ hasText: 'File dei dati illeggibile' })).toBeVisible()
  expect(github.scritture).toBe(0)
})

test('le light novel passano nel loro file, anche se un dispositivo vecchio le rimette', async ({ page, github }) => {
  const tutte = collezione()
  github.file = {}
  github.scrivi('collezione.json', tutte)
  await apri(page)
  const inFile = (nome: string) => Object.keys(JSON.parse(github.file[nome].testo).serie)
  const divise = () => {
    expect(inFile('collezione.json')).not.toContain('cometa')
    expect(inFile('novel.json')).toEqual(['cometa'])
    expect(github.dati).toEqual(tutte)
  }
  divise()
  expect(github.scritture).toBe(2)

  // la versione vecchia conosce un file solo, e ci scrive tutto ciò che ha
  tutte.serie.cometa.vol[2] = [1, Date.now()]
  github.scrivi('collezione.json', tutte)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect.poll(() => github.scritture).toBe(4)
  await sincronizzata(page)
  divise()
})
