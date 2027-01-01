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
  expect.soft(await righe(page.getByRole('listitem').getByText('One Piece', { exact: true }))).toBe(1)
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

test('sul telefono i filtri attivi hanno tutta la riga, e "Togli filtri" sta accanto al conteggio', async ({
  page,
  github,
}) => {
  await page.setViewportSize({ width: 390, height: 664 })
  github.altroDispositivo((d) => {
    d.serie.eco = { ...d.serie.eco, generi: ['Fantascienza'], target: 'Shonen', t: Date.now() }
  })
  await page.goto('/#/?genere=Fantascienza&target=Shonen&speciali=si')
  await page.reload()
  await sincronizzata(page)
  const perche = await riquadro(page.locator('#perche'))
  const quante = await riquadro(page.locator('#quante'))
  const togli = await riquadro(page.getByRole('button', { name: 'Togli filtri' }))
  expect.soft(perche.width).toBeGreaterThan(350)
  expect.soft(Math.abs(togli.y + togli.height / 2 - quante.y - quante.height / 2)).toBeLessThan(2)
  expect.soft(perche.y).toBeGreaterThanOrEqual(quante.y + quante.height)
})

test('senza risultati, "Togli ricerca e filtri" non è in fila con gli altri posti', async ({ page }) => {
  await cerca(page, 'cometa')
  const altrove = await riquadro(page.getByRole('link', { name: 'Light novel: 1' }))
  const togli = page.getByRole('button', { name: 'Togli ricerca e filtri' })
  expect((await riquadro(togli)).y).toBeGreaterThanOrEqual(altrove.y + altrove.height)
  await cerca(page, 'niente di simile')
  await expect(page.getByText('Nessuna serie trovata.')).toBeVisible()
  await togli.click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test("nel modulo dei Funko l'edizione è più larga del numero, in quello dei LEGO no", async ({ page }) => {
  for (const [collezione, apre, secondo, volte] of [
    ['Funko Pop', 'Aggiungi Funko', 'Edizione', 2],
    ['LEGO', 'Aggiungi set', 'Pezzi', 1],
  ] as const) {
    await collezioneAperta(page, collezione)
    await page.getByRole('button', { name: apre }).click()
    const f = page.getByRole('dialog')
    const largo = async (nome: string) => (await riquadro(f.getByLabel(nome, { exact: true }))).width
    await expect(f.getByLabel('Numero')).toBeVisible()
    await expect.poll(async () => (await largo(secondo)) / (await largo('Numero'))).toBeCloseTo(volte, 1)
    await page.keyboard.press('Escape')
    await expect(f).toBeHidden()
  }
})

test('la ricerca è alta per il dito, come "Filtri"', async ({ page }) => {
  test.skip(!telefono(page), 'riguarda gli schermi a tocco')
  const ricerca = await riquadro(page.getByRole('searchbox'))
  const filtri = await riquadro(page.getByRole('button', { name: 'Filtri' }))
  expect(ricerca.height).toBe(filtri.height)
})

test("senza avvisi, sopra i pulsanti di Scollega c'è una distanza sola", async ({ page }) => {
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: /^Scollega/ }).click()
  const f = page.getByRole('dialog')
  const testo = await riquadro(f.locator('p').first())
  const scollega = await riquadro(f.getByRole('button', { name: 'Scollega', exact: true }))
  expect(scollega.y - testo.y - testo.height).toBeLessThan(20)
})

test('finestre strette: ricerca e filtri in riga da 900px, i cinque numeri del riepilogo da 1010', async ({ page }) => {
  const nonEsce = async (quando: string) =>
    expect
      .soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), quando)
      .toBeLessThanOrEqual(0)
  for (const width of [900, 960]) {
    await page.setViewportSize({ width, height: 800 })
    const ricerca = await riquadro(page.getByRole('searchbox'))
    const situazione = await riquadro(page.getByRole('radiogroup', { name: 'Situazione' }))
    expect.soft(situazione.x, `${width}`).toBeGreaterThan(ricerca.x + ricerca.width)
    await nonEsce(`${width}`)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await vista(page, 'Riepilogo')
  await page.setViewportSize({ width: 1010, height: 800 })
  const alti = await page
    .locator('dl[aria-label="Collezioni"] > div')
    .evaluateAll((l) => l.map((e) => e.getBoundingClientRect().y))
  expect.soft(alti).toHaveLength(5)
  expect.soft(new Set(alti).size).toBe(1)
  await nonEsce('1010')
})

const FINESTRE = [
  [390, 844],
  [844, 390],
  [820, 1180],
  [900, 800],
  [1000, 800],
  [1280, 800],
]
/** Dove inizia l'elenco, o ciò che c'è al suo posto, dall'inizio della pagina. */
const inizio = (page: Page) =>
  page.evaluate(() => {
    const sotto = document.querySelector('#quante')!.parentElement!.nextElementSibling!
    return sotto.getBoundingClientRect().y + scrollY
  })

test("l'elenco inizia sempre nello stesso punto, con qualunque filtro, ordine, ricerca e collezione", async ({
  page,
  github,
}) => {
  test.slow()
  const lungo = 'Una serie di personaggi con un nome davvero molto lungo, che in una riga non ci sta'
  github.altroDispositivo((d) => {
    d.serie.eco = { ...d.serie.eco, generi: ['Fantascienza'], target: 'Shonen', t: Date.now() }
    d.oggetti!.bardo = { ...d.oggetti!.bardo, gruppo: lungo, t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  const casi = [
    ['', 'titolo', 'nome'],
    ['?genere=Fantascienza', 'titolo', 'nome'],
    ['', 'aggiunta', 'numero'],
    ['?genere=Fantascienza&target=Shonen&speciali=si&uno=si', 'aggiunta', 'numero'],
    ['?cerca=niente+di+simile', 'titolo', 'nome'],
    ['?gruppo=' + encodeURIComponent(lungo), 'titolo', 'numero'],
  ]
  const posti: Record<string, Record<string, number>> = {}
  for (const collezione of ['', 'novel', 'funko', 'lego'])
    for (const [cerca, serie, oggetti] of casi) {
      await page.evaluate(
        ([s, o]) => {
          localStorage.setItem('ordine', s)
          localStorage.setItem('ordineOggetti', o)
        },
        [serie, oggetti],
      )
      await page.goto('/#/' + collezione + cerca)
      await page.reload()
      await expect(page.locator('#perche')).toBeVisible()
      for (const [width, height] of FINESTRE) {
        await page.setViewportSize({ width, height })
        ;(posti[width] ??= {})[`${collezione || 'manga'} ${cerca} ${serie}`] = await inizio(page)
      }
    }
  for (const [larga, p] of Object.entries(posti)) {
    const y = Object.values(p)
    expect.soft(Math.max(...y) - Math.min(...y), larga + ' ' + JSON.stringify(p)).toBeLessThan(1)
  }
})

test('filtrando con la pagina già scorsa, la pagina non torna in alto da sola', async ({ page, github }) => {
  github.altroDispositivo((d) => {
    for (let i = 0; i < 40; i++) d.serie['altra' + i] = { ...d.serie.drago, titolo: 'Altra ' + i, t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  await page.evaluate(() => scrollTo(0, 80))
  const y = () => page.evaluate(() => scrollY)
  await page.evaluate(() =>
    document.querySelector<HTMLInputElement>('input[type=search]')!.focus({ preventScroll: true }),
  )
  await page.keyboard.type('eco')
  await expect(page.getByRole('list', { name: 'Serie' }).getByRole('listitem')).toHaveCount(1)
  expect.soft(await y()).toBe(80)
  await page.keyboard.type(' che non esiste')
  await expect(page.getByText('Nessuna serie trovata.')).toBeVisible()
  expect.soft(await y()).toBe(80)
})

test('serie dei Funko e tema dei LEGO si scelgono senza aprire un riquadro', async ({ page }) => {
  await collezioneAperta(page, 'Funko Pop')
  const gruppo = page.getByRole('combobox', { name: 'Serie' })
  await expect(gruppo.locator('option')).toHaveText(['Serie: tutte', 'Fiabe', 'Spazio'])
  await gruppo.selectOption('Spazio')
  await expect(page.getByRole('list', { name: 'Funko Pop' }).getByRole('listitem')).toHaveText([/Astronauta/])
  await expect(page.locator('#perche')).toHaveText('Spazio')
  await page.getByRole('button', { name: 'Togli filtri' }).click()
  await expect(gruppo).toHaveValue('')
  await page.getByRole('button', { name: 'Ordina' }).click()
  await page.getByRole('combobox', { name: 'Ordina' }).selectOption('Per numero')
  await page.keyboard.press('Escape')
  await expect(page.locator('#perche')).toHaveText('Per numero')
  await collezioneAperta(page, 'LEGO')
  await expect(page.getByRole('combobox', { name: 'Tema' }).locator('option')).toHaveText(['Tema: tutti', 'Mare'])
})
