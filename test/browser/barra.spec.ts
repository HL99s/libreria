import { apri, expect, schede, test, vista } from './base'

// Su iPhone, se la pagina è più corta dello schermo, la barra in basso si sposta verso l'alto. Il difetto si vede
// solo sul dispositivo: qui si controlla la condizione che lo evita.
test('ogni pagina riempie lo schermo, anche con poco contenuto', async ({ page, github }) => {
  github.dati = { versione: 1, serie: {} }
  await apri(page)
  for (const nome of ['Collezione', 'Da comprare', 'Riepilogo', 'Cronologia', 'Impostazioni']) {
    await vista(page, nome)
    await expect(page.getByRole('heading', { level: 1, name: nome })).toBeVisible()
    const manca = await page.evaluate(() => window.innerHeight - document.body.getBoundingClientRect().height)
    expect.soft(manca, nome).toBeLessThanOrEqual(0)
  }
})

test('sul telefono "Altro" apre le pagine che non stanno nella barra', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 800, 'sul PC ci stanno tutte')
  await apri(page)
  const barra = page.getByRole('navigation')
  const altro = barra.getByRole('button', { name: 'Altro' })
  const menu = page.getByRole('menu')
  await expect(barra.getByRole('link').filter({ visible: true })).toHaveText(['Collezione', 'Da comprare', 'Riepilogo'])
  await altro.click()
  await expect(menu.getByRole('menuitem')).toHaveText(['Cronologia', 'Impostazioni'])
  await expect(menu).toBeInViewport({ ratio: 1 })
  // un tocco fuori lo chiude senza premere ciò che c'è sotto
  const serie = (await page.getByRole('list', { name: 'Serie' }).getByRole('link').first().boundingBox())!
  await page.mouse.click(serie.x + serie.width / 2, serie.y + serie.height / 2)
  await expect(menu).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Collezione' })).toBeVisible()
  // "Indietro" lo chiude senza lasciare la pagina
  await vista(page, 'Riepilogo')
  await altro.click()
  await expect(menu).toBeVisible()
  await page.goBack()
  await expect(menu).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Riepilogo' })).toBeVisible()
  await vista(page, 'Cronologia')
  await expect(menu).toBeHidden()
  await expect(altro).toHaveAttribute('data-attiva')
})

test('"Collezione" resta accesa aprendo una serie', async ({ page }) => {
  await apri(page)
  await schede(page).getByRole('link').first().click()
  await expect(page.getByRole('button', { name: 'Modifica' })).toBeVisible()
  const voce = page.getByRole('navigation').getByRole('link', { name: 'Collezione' })
  await expect(voce).toHaveAttribute('aria-current', 'true')
  await vista(page, 'Riepilogo')
  await expect(voce).not.toHaveAttribute('aria-current')
})

// Lo spazio della tacca nel browser è zero: qui si imposta quello di un iPhone 13 girato.
test("con l'iPhone in orizzontale niente finisce sotto la tacca", async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'il PC non ha la tacca')
  const tacca = 47
  await apri(page)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate((n) => {
    for (const lato of ['--sinistra', '--destra']) document.documentElement.style.setProperty(lato, `${n}px`)
  }, tacca)
  const barra = page.getByRole('navigation')
  for (const nome of ['Collezione', 'Da comprare', 'Riepilogo', 'Cronologia', 'Impostazioni']) {
    await barra.getByRole('link', { name: nome, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: nome })).toBeVisible()
    const lati = await page.evaluate(() => {
      const r = [...document.querySelectorAll('nav a, main *')]
        .map((e) => e.getBoundingClientRect())
        .filter((x) => x.width)
      const bordo = document.querySelector('nav')!.getBoundingClientRect().right
      const pagina = document.querySelector('h1')!.getBoundingClientRect().left
      return [Math.min(...r.map((x) => x.left)), innerWidth - Math.max(...r.map((x) => x.right)), pagina - bordo]
    })
    expect.soft(lati[0], `${nome}: a sinistra`).toBeGreaterThanOrEqual(tacca)
    expect.soft(lati[1], `${nome}: a destra`).toBeGreaterThanOrEqual(tacca)
    expect.soft(lati[2], `${nome}: accanto alla barra`).toBeGreaterThan(0)
  }
  await barra.getByRole('link', { name: 'Collezione', exact: true }).click()
  const situazione = page.getByRole('radiogroup', { name: 'Situazione' })
  expect(await situazione.evaluate((e) => e.scrollWidth - e.clientWidth), 'scelta tagliata').toBeLessThanOrEqual(0)
  // la barra è più alta dello schermo? si scorre, e la scritta in fondo si raggiunge
  await page.locator('#stato').scrollIntoViewIfNeeded()
  await expect(page.locator('#stato')).toBeInViewport({ ratio: 1 })
})

test("con l'iPhone in orizzontale la schermata iniziale sta tra la tacca e la scritta della demo", async ({
  page,
}, info) => {
  test.skip(info.project.name === 'pc', 'il PC non ha la tacca')
  const tacca = 47
  const gira = () =>
    page.evaluate((n) => {
      for (const lato of ['--sinistra', '--destra']) document.documentElement.style.setProperty(lato, `${n}px`)
    }, tacca)
  const collega = page.getByRole('button', { name: 'Collega', exact: true })
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await gira()
  await expect(collega).toBeInViewport({ ratio: 1 })
  const lati = await page.evaluate(() => {
    const r = [...document.querySelectorAll('main *')].map((e) => e.getBoundingClientRect()).filter((x) => x.width > 1)
    return [Math.min(...r.map((x) => x.left)), innerWidth - Math.max(...r.map((x) => x.right))]
  })
  for (const l of lati) expect(l).toBeGreaterThanOrEqual(tacca)

  await page.goto('/?demo#/impostazioni')
  await page.getByRole('button', { name: /^Scollega/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Scollega', exact: true }).click()
  await expect(collega).toBeVisible()
  await gira()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const demo = (await page.getByRole('region', { name: 'Demo' }).boundingBox())!
  const c = (await collega.boundingBox())!
  expect(c.y + c.height).toBeLessThan(demo.y)
})
