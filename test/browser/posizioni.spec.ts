import type { Locator, Page } from '@playwright/test'
import {
  apri,
  apriSerie,
  cerca,
  collezione,
  collezioneAperta,
  expect,
  messaggio,
  modificaSerie,
  oggetti,
  sincronizzata,
  test,
  vista,
} from './base'

// Dove stanno le cose: ciò che si è corretto perché finiva tagliato, sfalsato o sotto il dito.
const telefono = (page: Page) => page.viewportSize()!.width < 800
const riquadro = async (l: Locator) => (await l.boundingBox())!
/** Un iPhone 13 girato, con lo spazio della tacca che nel browser è zero. */
async function gira(page: Page) {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate(() => {
    for (const lato of ['--sinistra', '--destra']) document.documentElement.style.setProperty(lato, '47px')
  })
}
const T = Date.UTC(2027, 1, 10, 12)

test.beforeEach(async ({ page, github }) => {
  github.dati = { ...collezione(), oggetti: oggetti() }
  await apri(page)
})

test('un doppio tocco su un volume non preme "Annulla", comparso sotto il dito', async ({ page, github }) => {
  test.skip(!telefono(page), 'sul PC il messaggio non sta sopra i volumi')
  // tanti volumi da comprare: riempiono lo schermo, anche dove compare il messaggio
  github.altroDispositivo((d) => {
    d.serie.drago = { ...d.serie.drago, vol: { 1: [1, T], 90: [1, T] }, t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  await vista(page, 'Da comprare')
  const annulla = messaggio(page).getByRole('button', { name: 'Annulla' })
  await page
    .getByRole('button', { name: /: volume 2 Regular/ })
    .first()
    .click()
  const a = await riquadro(annulla)
  await annulla.click()
  await expect(annulla).toBeHidden()
  const [x, y] = [a.x + a.width / 2, a.y + a.height / 2]
  // tocca il volume che sta proprio lì
  const quale = await page.evaluate(
    ([x, y]) => {
      const sotto = document.elementFromPoint(x, y)?.closest('button')
      if (sotto) return sotto.getAttribute('aria-label')
      // tra un pulsante e l'altro: si sposta la pagina di poco
      scrollBy(0, 26)
      return document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label') ?? null
    },
    [x, y],
  )
  expect(quale).toMatch(/^Segna come comprato/)
  await page.waitForTimeout(600)
  await page.mouse.click(x, y)
  await expect(annulla).toBeVisible()
  await page.mouse.click(x, y)
  const preso = page.getByRole('button', {
    name: quale!.replace('Segna come comprato', 'Comprato, tocca per annullare'),
  })
  await expect(preso).toBeVisible()
  await expect(annulla).toBeVisible()
  // dopo un attimo funziona
  await page.waitForTimeout(600)
  await page.mouse.click(x, y)
  await expect(annulla).toBeHidden()
  await expect(preso).toHaveCount(0)
})

test("con l'iPhone in orizzontale il riquadro dei filtri si vede tutto scorrendo", async ({ page }) => {
  await gira(page)
  await page.getByRole('button', { name: 'Filtri' }).click()
  const ultima = page.getByRole('checkbox').last()
  await expect(page.getByLabel('Ordina')).toBeVisible()
  await page.evaluate(() => scrollTo(0, 250))
  await page.waitForTimeout(300)
  await expect(ultima).toBeVisible()
  await ultima.scrollIntoViewIfNeeded()
  await expect(ultima).toBeInViewport({ ratio: 1 })
})

test("con l'iPhone in orizzontale la serie usa tutta la larghezza", async ({ page }) => {
  await apriSerie(page, 'eco')
  await gira(page)
  const titolo = await riquadro(page.getByRole('heading', { name: /^Hai / }))
  expect(titolo.height).toBeLessThan(60)
  const foto = await riquadro(page.getByRole('button', { name: /^Ingrandisci/ }))
  expect(titolo.x).toBeLessThanOrEqual(foto.x + 1)
})

test("con l'iPhone in orizzontale l'avviso di rete assente si legge tutto nella barra", async ({ page, context }) => {
  await gira(page)
  await context.setOffline(true)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await page.getByRole('link', { name: 'Da comprare' }).click()
  await page
    .getByRole('button', { name: /^Segna come comprato/ })
    .first()
    .click()
  const stato = page.locator('#stato')
  await expect(stato).toContainText('Nessuna connessione', { timeout: 15_000 })
  await expect(stato).toBeInViewport({ ratio: 1 })
  await context.setOffline(false)
})

test("con l'iPhone in orizzontale i quattro numeri del riepilogo stanno in riga", async ({ page }) => {
  await vista(page, 'Riepilogo')
  await gira(page)
  for (const nome of ['Collezioni', 'Manga']) {
    const dati = page.locator(`dl[aria-label="${nome}"] > div`)
    const alti = await dati.evaluateAll((l) => l.slice(-4).map((e) => e.getBoundingClientRect().y))
    expect.soft(new Set(alti).size, nome).toBe(1)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('sul telefono i pulsanti di una conferma sono allineati', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const f = await modificaSerie(page, 'eco')
  await f.getByLabel('Titolo', { exact: true }).fill('Altro')
  await page.keyboard.press('Escape')
  const c = page.getByRole('dialog', { name: 'Modifiche non salvate' })
  const si = await riquadro(c.getByRole('button', { name: 'Esci senza salvare' }))
  const no = await riquadro(c.getByRole('button', { name: 'Continua a modificare' }))
  expect(si.x).toBeCloseTo(no.x, 0)
  expect(si.width).toBeCloseTo(no.width, 0)
  expect(si.y).toBeLessThan(no.y)
})

test("da comprare: volumi alti per il dito, spunta staccata e messaggio lontano dall'ultimo", async ({ page }) => {
  await vista(page, 'Da comprare')
  const due = page.getByRole('button', { name: /: volume 2 Regular/ }).first()
  expect.soft((await riquadro(due)).height).toBeGreaterThanOrEqual(44)
  await due.click()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const ultimo = await riquadro(page.getByRole('button', { name: /comprato: Cuoco/ }))
  const avviso = await riquadro(messaggio(page).locator('> div'))
  // se la pagina è corta il messaggio sta comunque più in basso
  expect.soft(avviso.y - ultimo.y - ultimo.height).toBeGreaterThanOrEqual(20)
})

test('cronologia: foto e titolo partono insieme, il mese non copre la riga scelta, la data resta in vista', async ({
  page,
  github,
}) => {
  github.altroDispositivo((d) => {
    for (let n = 1; n <= 20; n++)
      d.serie['x' + n] = {
        ...d.serie.bosco,
        titolo: `Serie ${n} con un titolo molto lungo, che sul telefono occupa più di due righe intere`,
        vol: { 1: [1, T + n] },
        ed: { '2|Variant di Natale': [1, T + n], '3|Limited con cofanetto': [1, T + n] },
      }
  })
  await page.reload()
  await sincronizzata(page)
  await vista(page, 'Cronologia')
  const riga = page.getByRole('link', { name: /Serie 10 / })
  await expect(riga).toBeVisible()
  const scarto = await riga.evaluate((e) => {
    const y = (x: Element) => x.getBoundingClientRect().y
    return Math.abs(y(e.firstElementChild!) - y(e.querySelector('b')!))
  })
  expect.soft(scarto).toBeLessThan(4)

  const mese = page.getByRole('heading', { name: 'Febbraio 2027' })
  await riga.evaluate((e) => {
    scrollTo(0, document.body.scrollHeight)
    e.focus()
    e.scrollIntoView({ block: 'start' })
  })
  const testata = await riquadro(mese.locator('..'))
  expect.soft((await riquadro(riga)).y).toBeGreaterThanOrEqual(testata.y + testata.height)
  if (!telefono(page)) {
    const data = page.getByRole('heading', { name: '10 febbraio' })
    await expect(data).toBeInViewport({ ratio: 1 })
    expect.soft((await riquadro(data)).y).toBeGreaterThanOrEqual(testata.y + testata.height)
  }
})

test('nei moduli le etichette sono tutte grandi uguali ed "Elimina" parte dove partono i campi', async ({ page }) => {
  const grande = (l: Locator) => l.evaluate((e) => getComputedStyle(e).fontSize)
  const f = await modificaSerie(page, 'eco')
  expect.soft(await grande(f.getByText('Generi', { exact: true }))).toBe('16px')
  const sinistra = async (l: Locator) =>
    l.evaluate((e) => {
      const r = document.createRange()
      r.selectNodeContents(e)
      return r.getBoundingClientRect().left
    })
  const campo = await riquadro(f.getByLabel('Titolo', { exact: true }))
  expect.soft(Math.abs((await sinistra(f.getByText('Elimina serie'))) - campo.x)).toBeLessThan(3)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  const a = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  for (const nome of ['Dove lo aggiungi?', 'Edizione'])
    expect.soft(await grande(a.getByText(nome, { exact: true })), nome).toBe('16px')
  await page.keyboard.press('Escape')
  await collezioneAperta(page, 'Funko Pop')
  await page.getByRole('button', { name: 'Aggiungi Funko' }).click()
  expect.soft(await grande(page.getByRole('dialog').getByText('Dove', { exact: true }))).toBe('16px')
})

test('impostazioni: la copia viene prima del tema, e sul PC i comandi partono dallo stesso punto', async ({ page }) => {
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Sincronizzazione',
    'Copia della collezione',
    'Tema',
    'Scollega',
  ])
  await page.addInitScript(() => localStorage.removeItem('chiave'))
  await page.reload()
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('button', { name: 'Torna alla schermata iniziale' })).toBeVisible()
  if (telefono(page)) return
  const inizi = await page
    .locator('main section > div:last-child')
    .evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().left)))
  expect(inizi.length).toBeGreaterThan(3)
  expect(new Set(inizi).size, inizi.join()).toBe(1)
  // e nessun comando esce dalla colonna, con qualsiasi carattere
  const fuori = await page
    .locator('main section > div:last-child')
    .evaluateAll((l) => Math.max(...l.map((e) => e.scrollWidth - e.clientWidth)))
  expect(fuori).toBeLessThanOrEqual(0)
})

test('sul telefono le precisazioni vanno a capo intere', async ({ page, github }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  github.altroDispositivo((d) => {
    d.oggetti!.bardo = { ...d.oggetti!.bardo, numero: '1607', gruppo: 'One Piece', t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  const righe = (l: Locator) =>
    l.evaluate((e) => {
      const r = document.createRange()
      r.selectNodeContents(e)
      return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size
    })
  await collezioneAperta(page, 'Funko Pop')
  expect.soft(await righe(page.getByText('One Piece', { exact: true }))).toBe(1)
  await apriSerie(page, 'eco')
  expect.soft(await righe(page.getByText(/^\(di cui/))).toBe(1)
})

test('sul PC la collezione si sceglie accanto al titolo', async ({ page }) => {
  for (const width of [1000, 1366]) {
    await page.setViewportSize({ width, height: 768 })
    const scelta = await riquadro(page.getByRole('radiogroup', { name: 'Quale collezione' }))
    const titolo = await riquadro(page.getByRole('heading', { level: 1 }))
    const nuova = await riquadro(page.getByRole('button', { name: 'Aggiungi serie' }))
    expect.soft(scelta.x, `${width}`).toBeGreaterThan(titolo.x + titolo.width)
    expect.soft(scelta.x + scelta.width, `${width}`).toBeLessThan(nuova.x)
    expect.soft(Math.abs(scelta.y + scelta.height / 2 - nuova.y - nuova.height / 2), `${width}`).toBeLessThan(3)
  }
})

test('sul telefono dove cercare si vede anche con la tastiera aperta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await cerca(page, 'cometa')
  const altrove = await riquadro(page.getByRole('link', { name: 'Light novel: 1' }))
  expect(altrove.y + altrove.height).toBeLessThanOrEqual(410)
})

test("nell'app sull'iPhone i dati di un pezzo si vedono senza scorrere", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/oggetto/bardo')
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--alto', '47px')
    document.documentElement.style.setProperty('--barra-telefono', '94px')
  })
  const data = await riquadro(page.locator('main dd').last())
  const barra = await riquadro(page.getByRole('navigation'))
  expect(data.y + data.height).toBeLessThanOrEqual(barra.y)
})
