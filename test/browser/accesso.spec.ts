import type { Page } from '@playwright/test'
import {
  elimina,
  collezione,
  oggetti,
  apri,
  CHIAVE,
  expect,
  fuoriDiLato,
  schede,
  sincronizzata,
  test,
  vista,
} from './base'

/** Senza GitHub, con una serie inserita solo in questo browser. */
async function soloQui(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  await page.getByRole('dialog').getByLabel('Titolo', { exact: true }).fill('Prova')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Prova' })).toBeVisible()
  await vista(page, 'Impostazioni')
}
async function inserisci(page: Page, chiave: string) {
  await page.getByLabel('Chiave di accesso', { exact: true }).fill(chiave)
  await page.getByRole('button', { name: 'Collega', exact: true }).click()
}

test('rifiuta le chiavi sbagliate e ricorda quella buona', async ({ page }) => {
  await page.goto('/')
  const campo = page.getByLabel('Chiave di accesso', { exact: true })
  const errore = page.getByRole('alert')
  await campo.fill('con spazi')
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(errore).toContainText('caratteri non validi')
  await campo.fill('sbagliata')
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(errore).toContainText('non valida o scaduta')
  await campo.fill(CHIAVE)
  await page.getByRole('button', { name: 'Collega' }).click()
  await expect(schede(page)).toHaveCount(4)
  await page.reload()
  await expect(schede(page)).toHaveCount(4)
})

test('senza chiave funziona solo sul dispositivo', async ({ page, github }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await expect(page.locator('#stato')).toHaveText('Senza GitHub')
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  await page.getByRole('dialog').getByLabel('Titolo', { exact: true }).fill('Prova')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Prova' })).toBeVisible()
  await page.reload()
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(1)
  expect(github.richieste).toBe(0)
})

test('dalle impostazioni si collega GitHub', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Collega GitHub' }).click()
  await inserisci(page, CHIAVE)
  await expect(page.getByRole('button', { name: 'Sincronizza ora' })).toBeVisible()
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(4)
})

test('il tema scelto resta alla riapertura', async ({ page }) => {
  await apri(page)
  await vista(page, 'Impostazioni')
  for (const [nome, fondo] of [
    ['Scuro', 'rgb(18, 20, 24)'],
    ['Chiaro', 'rgb(236, 239, 243)'],
  ]) {
    await page.getByText(nome, { exact: true }).click()
    await expect(page.locator('body')).toHaveCSS('background-color', fondo)
    await page.reload()
    await expect(page.locator('body')).toHaveCSS('background-color', fondo)
    // anche la barra del browser segue il tema scelto, non quello del sistema
    const barra = nome === 'Scuro' ? '#121418' : '#eceff3'
    for (const m of await page.locator('meta[name=theme-color]').all())
      await expect(m).toHaveAttribute('content', barra)
  }
})

test('la pagina non scorre di lato', async ({ page, github }) => {
  github.dati = { ...collezione(), oggetti: oggetti() }
  await apri(page)
  for (const a of [
    '',
    'novel',
    'funko',
    'lego',
    'serie/bosco',
    'comprare',
    'riepilogo',
    'cronologia',
    'impostazioni',
  ]) {
    await page.goto('/#/' + a)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await fuoriDiLato(page), a).toBeLessThanOrEqual(0)
  }
})

test('con la chiave scaduta il pulsante nelle Impostazioni non cambia mentre si ritenta', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chiave', 'scaduta'))
  await page.goto('/')
  await vista(page, 'Impostazioni')
  const nuova = page.getByRole('main').getByRole('button', { name: 'Inserisci una nuova chiave' })
  await expect(nuova).toBeVisible()
  // GitHub non risponde finché non lo si dice
  let rispondi = () => {}
  const attesa = new Promise<void>((f) => (rispondi = f))
  await page.route('https://api.github.com/**', async (r) => {
    await attesa
    await r.fallback()
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(page.locator('#stato')).toHaveText('Sincronizzo…')
  expect(await nuova.count()).toBe(1)
  rispondi()
  await expect(page.locator('#stato')).toHaveText('Chiave non valida o scaduta')
  await expect(nuova).toBeVisible()
})

test('con la chiave scaduta se ne inserisce una nuova da dove ci si trova', async ({ page, github }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chiave')) localStorage.setItem('chiave', 'scaduta')
  })
  await page.goto('/')
  await vista(page, 'Riepilogo')
  const nuova = page.getByRole('button', { name: 'Inserisci una nuova chiave' })
  const f = page.getByRole('dialog', { name: 'Nuova chiave' })
  const chiudi = [
    () => page.goBack(),
    () => page.keyboard.press('Escape'),
    () => f.getByRole('button', { name: 'Annulla' }).click(),
  ]
  for (const torna of chiudi) {
    await nuova.click()
    await expect(f).toContainText('il posto di quella di prima')
    await torna()
    await expect(f).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Riepilogo' })).toBeVisible()
  }
  // non chiede nulla: la collezione è già quella di GitHub
  await nuova.click()
  await inserisci(page, CHIAVE)
  await sincronizzata(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(nuova).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'Riepilogo' })).toBeVisible()
  expect(github.scritture).toBe(0)
})

test("l'errore sulla chiave non sposta i pulsanti", async ({ page, github }) => {
  await page.goto('/')
  github.guasto = 404
  const collega = page.getByRole('button', { name: 'Collega', exact: true })
  const prima = await collega.boundingBox()
  await inserisci(page, 'altra')
  await expect(page.getByRole('alert')).toContainText('non ha accesso al repository')
  expect(await collega.boundingBox()).toEqual(prima)
})

test('sul PC le alternative stanno accanto alla chiave e tutto si vede senza scorrere', async ({ page }) => {
  await page.goto('/')
  const collega = page.getByRole('button', { name: 'Collega', exact: true })
  const altre = ['Continua senza GitHub', 'Apri la demo'].map((name) => page.getByRole('button', { name }))
  for (const [width, height] of [
    [1920, 1080],
    [1280, 720],
    [800, 600],
  ]) {
    await page.setViewportSize({ width, height })
    const c = (await collega.boundingBox())!
    for (const b of altre) {
      await expect(b).toBeInViewport({ ratio: 1 })
      expect((await b.boundingBox())!.x, `${width}: a destra`).toBeGreaterThan(c.x + c.width)
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0)
  }
  // sul telefono una sotto l'altra, con la chiave per prima
  await page.setViewportSize({ width: 390, height: 664 })
  const y = await Promise.all([collega, ...altre].map(async (b) => (await b.boundingBox())!.y))
  expect(y).toEqual(y.toSorted((a, b) => a - b))
})

test("sull'iPhone le tre scelte si vedono senza scorrere", async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'sul PC lo controlla la prova qui sopra')
  await page.goto('/')
  // iPhone 13 in Safari, poi nell'app installata, dove l'ora prende 47px in alto e 34 restano liberi in basso
  for (const [height, alto] of [
    [664, 0],
    [844 - 34, 47],
  ]) {
    await page.setViewportSize({ width: 390, height })
    await page.evaluate((n) => document.documentElement.style.setProperty('--alto', `${n}px`), alto)
    for (const name of ['Collega', 'Continua senza GitHub', 'Apri la demo'])
      await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
  }
  // nell'app installata non si scorre nemmeno a vuoto
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0)
})

test('su ogni telefono i testi più lunghi non spostano i pulsanti', async ({ page, github }, info) => {
  test.skip(info.project.name === 'pc', 'riguarda gli schermi stretti')
  // tanta roba in tutte le collezioni: il testo di "Senza GitHub" è il più lungo, e collegandosi si accorcia
  const tante = <T>(n: number, x: T) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${n}-${i}`, x]))
  const { astro, faro } = oggetti()
  const piena = {
    manga: { versione: 1, serie: tante(150, collezione().serie.alba) },
    oggetti: { ...tante(120, astro), ...tante(110, faro) },
  }
  await page.goto('/')
  github.guasto = 404
  const misure = () =>
    Promise.all(
      ['Collega', 'Continua senza GitHub', 'Apri la demo'].map((name) =>
        page.getByRole('button', { name, exact: true }).boundingBox(),
      ),
    )
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 700 })
    await page.evaluate((x) => {
      for (const [nome, v] of Object.entries(x)) localStorage.setItem(nome, JSON.stringify(v))
    }, piena)
    await page.reload()
    await expect(page.getByText('150 serie, 120 Funko Pop e 110 set LEGO')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const prima = await misure()
    await inserisci(page, 'altra')
    await page.getByRole('dialog').getByRole('button', { name: 'Elimina e collega' }).click()
    await expect(page.getByRole('alert')).toContainText('non ha accesso al repository')
    await expect(page.getByText('resta solo in questo browser')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await misure(), `${width}`).toEqual(prima)
  }
})

test("eliminata la collezione per collegarsi, l'errore non sposta i pulsanti", async ({ page }) => {
  await soloQui(page)
  await page.getByRole('button', { name: 'Torna alla schermata iniziale' }).click()
  await expect(page.getByText("c'è già una collezione")).toBeVisible()
  const pulsanti = ['Collega', 'Continua senza GitHub', 'Apri la demo'].map((name) =>
    page.getByRole('button', { name, exact: true }),
  )
  const misure = () => Promise.all(pulsanti.map((b) => b.boundingBox()))
  await page.evaluate(() => document.fonts.ready)
  const prima = await misure()
  await inserisci(page, 'sbagliata')
  await page.getByRole('dialog').getByRole('button', { name: 'Elimina e collega' }).click()
  await expect(page.getByRole('alert')).toContainText('non valida o scaduta')
  await expect(page.getByText('resta solo in questo browser')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await misure()).toEqual(prima)
})

test('chiusa la finestra durante il controllo, la chiave non si salva', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Collega GitHub' }).click()
  let rispondi = () => {}
  const attesa = new Promise<void>((f) => (rispondi = f))
  await page.route('https://api.github.com/**', async (r) => {
    await attesa
    await r.fallback()
  })
  await inserisci(page, CHIAVE)
  await page.getByRole('dialog').getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const risposta = page.waitForResponse('https://api.github.com/**')
  rispondi()
  await (await risposta).finished()
  await page.evaluate(() => new Promise((f) => setTimeout(f, 100)))
  expect(await page.evaluate(() => localStorage.getItem('chiave'))).toBeNull()
})

test('senza GitHub si torna alla schermata iniziale senza perdere la collezione', async ({ page, github }) => {
  await soloQui(page)
  const torna = page.getByRole('button', { name: 'Torna alla schermata iniziale' })
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await torna.click()
  await expect(page.getByText("c'è già una collezione: 1 serie")).toBeVisible()
  // dall'inizio, anche se si era in fondo alle Impostazioni
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.reload()
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  // si arriva alla collezione, non alle Impostazioni da cui si era partiti
  await expect(schede(page)).toHaveCount(1)
  // anche da lì, prima di collegare, si chiede; e se ne può fare una copia senza uscire
  await vista(page, 'Impostazioni')
  await torna.click()
  await inserisci(page, CHIAVE)
  const domanda = page.getByRole('dialog', { name: "Qui c'è già una collezione" })
  await domanda.getByRole('button', { name: 'Esporta prima la collezione' }).click()
  const esporta = page.getByRole('dialog', { name: 'Esporta la collezione' })
  await expect(esporta).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(esporta).toHaveCount(0)
  await domanda.getByRole('button', { name: 'Elimina e collega' }).click()
  await sincronizzata(page)
  await expect(schede(page)).toHaveCount(4)
  expect(github.scritture).toBe(0)
})

test('collegando la chiave, ciò che è solo in questo browser si elimina, dopo averlo confermato', async ({
  page,
  github,
}) => {
  await soloQui(page)
  await page.getByRole('button', { name: 'Collega GitHub' }).click()
  const domanda = page.getByRole('dialog', { name: "Qui c'è già una collezione" })
  // prima si conferma, poi si controlla la chiave
  await inserisci(page, '  ') // anche se non c'è scritto nulla di utile, altrimenti il pulsante sembrerebbe rotto
  await expect(domanda).toBeVisible()
  await page.keyboard.press('Escape')
  await inserisci(page, 'sbagliata')
  await expect(domanda).toContainText('1 serie')
  await domanda.getByRole('button', { name: 'Annulla' }).click()
  await expect(domanda).toBeHidden()
  expect(github.richieste).toBe(0)
  expect(await page.evaluate(() => localStorage.getItem('manga'))).toContain('Prova')
  // si elimina subito, anche se poi la chiave è sbagliata
  await page.getByRole('button', { name: 'Collega', exact: true }).click()
  await domanda.getByRole('button', { name: 'Elimina e collega' }).click()
  await expect(page.getByRole('alert')).toContainText('non valida o scaduta')
  await expect(domanda).toBeHidden()
  expect(await page.evaluate(() => ['chiave', 'manga'].map((k) => localStorage.getItem(k)))).toEqual([null, null])
  // non c'è più nulla da eliminare, quindi non lo si chiede di nuovo
  await inserisci(page, CHIAVE)
  await sincronizzata(page)
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(4)
  await expect(schede(page).filter({ hasText: 'Prova' })).toHaveCount(0)
  expect(github.scritture).toBe(0)
})

test('di una serie già eliminata non si chiede e su GitHub non arriva', async ({ page, github }) => {
  await soloQui(page)
  await vista(page, 'Collezione')
  await schede(page).getByRole('link').click()
  await elimina(page)
  await expect(schede(page)).toHaveCount(0)
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('button', { name: 'Elimina da questo browser' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Collega GitHub' }).click()
  await inserisci(page, CHIAVE)
  await sincronizzata(page)
  expect(github.scritture).toBe(0)
})

test('senza GitHub si può svuotare il dispositivo, dopo averlo confermato', async ({ page, context }) => {
  await soloQui(page)
  const altra = await context.newPage()
  await altra.goto('/')
  await expect(schede(altra)).toHaveCount(1)

  await page.getByRole('button', { name: 'Elimina da questo browser' }).click()
  const domanda = page.getByRole('dialog', { name: 'Elimina la collezione' })
  await expect(domanda).toContainText('1 serie')
  await domanda.getByRole('button', { name: 'Annulla' }).click()
  await expect(domanda).toBeHidden()
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(1)

  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Elimina da questo browser' }).click()
  await domanda.getByRole('button', { name: 'Elimina', exact: true }).click()
  // anche l'altra scheda, che altrimenti riscriverebbe la collezione
  for (const p of [page, altra]) await expect(p.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
  expect(
    await page.evaluate(() =>
      ['manga', 'oggetti', 'soloQui', 'daInviare'].filter((k) => localStorage.getItem(k) !== null),
    ),
  ).toEqual([])
})

test("senza GitHub avvisa che Safari elimina la collezione, tranne che nell'app sulla Home", async ({ page }) => {
  const avviso = page.getByText('la collezione viene eliminata')
  const safari =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile Safari/604.1'
  const chrome = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36'
  await page.addInitScript(() => {
    const vero = matchMedia.bind(window)
    window.matchMedia = (q) => (/standalone/.test(q) ? ({ matches: !!sessionStorage.home } as MediaQueryList) : vero(q))
    Object.defineProperty(navigator, 'userAgent', { get: () => sessionStorage.browser })
  })
  await page.goto('/')
  await expect(page.getByText('resta solo in questo browser')).toBeVisible()
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  for (const [browser, home, si] of [
    [safari, '', true],
    [safari, '1', false],
    [chrome, '', false],
  ] as const) {
    await page.evaluate((x) => Object.assign(sessionStorage, x), { browser, home })
    await page.reload()
    await expect(page.getByText(`La collezione è solo in ${home ? 'questa app' : 'questo browser'}`)).toBeVisible()
    await expect(avviso).toHaveCount(si ? 1 : 0)
  }
})

test('la pagina ha la Content-Security-Policy, che ferma script e richieste estranei', async ({ browser }) => {
  // a parte: nelle altre prove un blocco è un errore
  const page = await browser.newPage()
  await page.goto('/')
  const esito = await page.evaluate(async () => {
    const s = document.createElement('script')
    s.textContent = 'window.entrato = true'
    document.head.append(s)
    const richiesta = await fetch('https://example.com/', { mode: 'no-cors' }).then(
      () => 'partita',
      () => 'fermata',
    )
    const regole = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')
    return { entrato: 'entrato' in window, richiesta, regole }
  })
  expect(esito).toEqual({
    entrato: false,
    richiesta: 'fermata',
    regole: expect.stringContaining("connect-src 'self' https://api.github.com;"),
  })
  await page.close()
})
