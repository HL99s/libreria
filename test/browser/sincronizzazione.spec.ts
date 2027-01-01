import {
  aggiungiVolume,
  apri,
  apriSerie,
  CHIAVE,
  collezione,
  expect,
  modificaSerie,
  oggetti,
  sincronizzata,
  test,
  vista,
} from './base'
import { telefono } from './misure'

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
    await github.arriva(page, (d) => {
      d.serie.alba.vol[n] = [1, Date.now()]
      d.serie.alba.ed = { ...d.serie.alba.ed, [`1|Limited ${n}`]: [1, Date.now()] }
    })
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
  github.guasto = 'rete'
  await aggiungiVolume(page, 'alba', '7')
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione · modifiche da inviare', { timeout: 10_000 })
  github.guasto = 0
  await context.setOffline(false)
  await sincronizzata(page)
  expect(github.dati!.serie.alba.vol[7][0]).toBe(1)
})

test("senza rete l'avviso non sposta la pagina", async ({ page, context, github }) => {
  await apri(page)
  await vista(page, 'Da comprare')
  const titolo = page.getByRole('heading', { name: 'Da comprare' })
  const prima = await titolo.boundingBox()
  await context.setOffline(true)
  github.guasto = 'rete'
  await page.getByRole('button', { name: 'Segna come comprato: volume 2 Regular' }).first().click()
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione · modifiche da inviare', { timeout: 10_000 })
  if (telefono(page)) await expect(page.getByRole('status').filter({ hasText: 'Nessuna connessione' })).toBeVisible()
  expect(await titolo.boundingBox()).toEqual(prima)
})

test('non sovrascrive un file rovinato', async ({ page, github }) => {
  github.scrivi('dati/novel.json', '{rotto')
  await page.addInitScript((k) => localStorage.setItem('chiave', k), CHIAVE)
  await page.goto('/')
  await expect(page.locator('#stato')).toHaveText('File dei dati illeggibile')
  if (telefono(page))
    await expect(page.getByRole('status').filter({ hasText: 'File dei dati illeggibile' })).toBeVisible()
  expect(github.scritture).toBe(0)
})

test('un errore da risolvere si nota in ogni pagina, anche su PC', async ({ page, github }) => {
  await apri(page)
  const normale = await page.locator('#stato').evaluate((e) => getComputedStyle(e).color)
  github.scrivi('dati/novel.json', '{rotto')
  await page.evaluate(() => dispatchEvent(new Event('online')))
  const avviso = page.getByRole('main').getByRole('status').filter({ hasText: 'File dei dati illeggibile' })
  const riprova = avviso.getByRole('button', { name: 'Riprova' })
  await expect(riprova).toBeVisible()
  await expect(page.locator('#stato')).toHaveText('File dei dati illeggibile')
  if (!telefono(page)) await expect(page.locator('#stato')).not.toHaveCSS('color', normale)
  // si riprova da lì, senza passare dalle Impostazioni
  github.scrivi('dati/novel.json', { versione: 1, serie: {} })
  await riprova.click()
  await expect(avviso).toBeHidden()
  await sincronizzata(page)
})

test("con l'app aperta e visibile le novità arrivano da sole, anche dopo un errore", async ({ page, github }) => {
  // fastForward e non runFor, che farebbe scadere anche le richieste in corso
  await page.clock.install()
  await apri(page)
  const cambia = (titolo: string) =>
    github.altroDispositivo((d) => {
      d.serie.alba = { ...d.serie.alba, titolo, t: d.serie.alba.t + 1 }
    })
  const titolo = (t: string) => page.getByRole('list', { name: 'Serie' }).getByText(t).last()
  cambia('Alba due')
  await page.clock.fastForward(125_000)
  await expect(titolo('Alba due')).toBeVisible()

  // tornando sulla finestra, senza aspettare
  await sincronizzata(page)
  cambia('Alba tre')
  await page.clock.fastForward(35_000)
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await expect(titolo('Alba tre')).toBeVisible()

  await sincronizzata(page)
  github.guasto = 'rete'
  await page.clock.fastForward(125_000)
  await expect(page.locator('#stato')).toHaveText('Nessuna connessione')
  github.guasto = 0
  await page.clock.fastForward(125_000)
  await sincronizzata(page)

  // non mentre è nascosta
  const { richieste } = github
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }))
  for (let i = 0; i < 5; i++) await page.clock.fastForward(125_000)
  expect(github.richieste).toBe(richieste)
})

test("un tocco appena aperta l'app non rimette la scheda di prima", async ({ page, github }) => {
  await apri(page)
  await apriSerie(page, 'alba')
  await sincronizzata(page)
  github.altroDispositivo((d) => {
    d.serie.alba = { ...d.serie.alba, titolo: 'Alba nuova', cop: 'alba-b.jpg', t: Date.now() }
  })
  // GitHub risponde piano: si tocca quando sullo schermo c'è ancora la scheda vecchia
  await page.route('https://api.github.com/**', async (r) => {
    await new Promise((f) => setTimeout(f, 1000))
    await r.fallback()
  })
  await page.reload()
  await page.getByRole('switch', { name: 'Sto completando questa serie' }).click()
  await expect(page.getByRole('heading', { level: 1, name: "Alba d'acciaio" })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Alba nuova' })).toBeVisible({ timeout: 10_000 })
  await expect
    .poll(() => github.dati.serie.alba, { timeout: 15_000 })
    .toMatchObject({ titolo: 'Alba nuova', cop: 'alba-b.jpg', segui: true })
})

test("al primo collegamento non dice che la collezione è vuota finché non l'ha scaricata", async ({ page, github }) => {
  github.guasto = 'rete'
  await page.addInitScript((k) => localStorage.setItem('chiave', k), CHIAVE)
  await page.goto('/')
  await expect(page.getByText('La collezione non è ancora arrivata da GitHub.')).toBeVisible()
  await expect(page.getByText(/Questa collezione è vuota/)).toHaveCount(0)
  github.guasto = 0
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await sincronizzata(page)
  await expect(page.getByRole('list', { name: 'Serie' }).getByRole('listitem')).toHaveCount(4)
})

test('le Impostazioni dicono dove sta la collezione, la versione e come creare una chiave', async ({
  page,
  github,
}) => {
  await apri(page)
  await vista(page, 'Impostazioni')
  await expect(page.getByText('Le modifiche si inviano da sole.')).toBeVisible()
  await expect(
    page.getByText(/^Versione (del (?!8 |11 )|dell'(?=8 |11 ))\d{1,2} [a-z]+ \d{4}, \d{2}:\d{2}$/),
  ).toBeVisible()
  github.guasto = 401
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await page.getByRole('main').getByRole('button', { name: 'Inserisci una nuova chiave' }).click()
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Crea la chiave su GitHub' })).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/settings\/personal-access-tokens\/new\?/,
  )
})

test('se un altro dispositivo elimina ciò che si sta modificando, il modulo resta e salvando torna', async ({
  page,
  github,
}) => {
  github.dati = { ...collezione(), oggetti: oggetti() }
  await apri(page)
  let f = await modificaSerie(page, 'alba')
  await f.getByLabel('Editore').fill('Editore Tre')
  await github.arriva(page, (d) => Object.assign(d.serie.alba, { eliminata: true, t: Date.now() }))
  await expect(page.getByText('Serie non trovata')).toBeVisible()
  await expect(f.getByLabel('Editore')).toHaveValue('Editore Tre')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Manga · Editore Tre')).toBeVisible()

  await page.goto('/#/oggetto/faro')
  await page.getByRole('button', { name: 'Modifica' }).click()
  f = page.getByRole('dialog', { name: /^Modifica/ })
  await f.getByLabel('Note').fill('Con la scatola')
  await github.arriva(page, (d) => Object.assign(d.oggetti!.faro, { eliminato: true, t: Date.now() }))
  await expect(page.getByText('Funko o LEGO non trovato')).toBeVisible()
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Con la scatola')).toBeVisible()
  await sincronizzata(page)
  expect(github.dati.oggetti!.faro).toMatchObject({ tipo: 'lego', eliminato: false, note: 'Con la scatola' })
  expect(github.dati.serie.alba).toMatchObject({ eliminata: false, editore: 'Editore Tre' })
})
