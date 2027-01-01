import type { Page } from '@playwright/test'
import { apri, apriSerie, expect, test } from './base'

const CONDIZIONE = '(display-mode:standalone)'

/** Chrome non sa fingersi un'app installata: si risponde di sì a chi lo chiede da JavaScript. */
const fingiApp = (page: Page) =>
  page.addInitScript(() => {
    const vera = window.matchMedia.bind(window)
    window.matchMedia = (q) => vera(q.includes('display-mode: standalone') ? 'all' : q)
  })
const gestoAnnullato = (page: Page) =>
  page.evaluate(() => !document.body.dispatchEvent(new Event('gesturestart', { bubbles: true, cancelable: true })))

test("il gesto di Safari è annullato solo nell'app installata", async ({ page, context, github }) => {
  await apri(page)
  expect(await gestoAnnullato(page)).toBe(false)
  await expect(page.locator('meta[name=viewport]')).not.toHaveAttribute('content', /user-scalable/)
  const app = await context.newPage()
  await github.collega(app)
  await fingiApp(app)
  await app.goto('./')
  await expect(app.getByRole('navigation')).toBeVisible()
  expect(await gestoAnnullato(app)).toBe(true)
})

// i due blocchi si provano da soli: devono bastare entrambi
for (const [blocco, dove] of [
  ['css', "non ingrandiscono nell'app installata, con il CSS"],
  ['viewport', "non ingrandiscono nell'app installata, con il viewport"],
  ['', 'ingrandiscono nel browser'],
])
  test(`due dita ${dove}`, async ({ page }) => {
    const { name } = test.info().project
    test.skip(name !== 'telefono' || !!process.env.CI, 'i gesti si simulano solo in Chrome, sul telefono')
    if (blocco === 'viewport') await fingiApp(page)
    // si fa valere sempre la regola scritta per l'app
    if (blocco === 'css')
      await page.route('**/*.css', async (r) => {
        const css = await (await r.fetch()).text()
        expect(css).toContain(CONDIZIONE)
        await r.fulfill({ contentType: 'text/css', body: css.replaceAll(CONDIZIONE, 'all') })
      })
    await apri(page)
    const cdp = await page.context().newCDPSession(page)
    const tocca = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      touchPoints: { x: number; y: number; id: number }[],
    ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const scala = () => page.evaluate(() => visualViewport!.scale)

    // su una serie, che ha già un suo touch-action, e sul titolo
    const serie = (await page.getByRole('list', { name: 'Serie' }).getByRole('link').first().boundingBox())!
    for (const [x, y] of [
      [195, 40],
      [serie.x + serie.width / 2, serie.y + serie.height / 2],
    ]) {
      const dita = (d: number) => [
        { x: x - d, y, id: 0 },
        { x: x + d, y, id: 1 },
      ]
      await tocca('touchStart', dita(20))
      for (let d = 25; d <= 80; d += 5) await tocca('touchMove', dita(d))
      await tocca('touchEnd', [])
      if (!blocco) return expect.poll(scala).toBeGreaterThan(1.2)
      await page.waitForTimeout(300)
      expect(await scala()).toBe(1)
    }

    // con un dito si scorre ancora
    await page.evaluate(() => (document.body.style.minHeight = '3000px'))
    await tocca('touchStart', [{ x: 195, y: 500, id: 0 }])
    for (let y = 480; y >= 200; y -= 20) await tocca('touchMove', [{ x: 195, y, id: 0 }])
    await tocca('touchEnd', [])
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  })

/** Eventi scritti a mano: così si prova anche con il motore di Safari, che non permette di simulare due dita. */
const dito = (page: Page, tipo: 'down' | 'move' | 'up', id: number, x: number, y: number) =>
  page.evaluate(
    ([t, pointerId, clientX, clientY]) =>
      document.elementFromPoint(+clientX, +clientY)!.dispatchEvent(
        new PointerEvent('pointer' + t, {
          pointerId: +pointerId,
          clientX: +clientX,
          clientY: +clientY,
          pointerType: 'touch',
          bubbles: true,
        }),
      ),
    [tipo, id, x, y],
  )

test('due dita ingrandiscono la foto aperta, un dito la sposta e la X la chiude', async ({ page }) => {
  await apri(page)
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: /^Ingrandisci/ }).click()
  const grande = page.getByRole('dialog', { name: /^Foto di/ })
  const foto = grande.locator('img')
  await page.waitForTimeout(400) // la fine dell'apertura
  const prima = (await foto.boundingBox())!
  const [x, y] = [prima.x + prima.width / 2, prima.y + prima.height / 2]
  const larga = async () => (await foto.boundingBox())!.width / prima.width

  await dito(page, 'down', 1, x - 30, y)
  await dito(page, 'down', 2, x + 30, y)
  await dito(page, 'move', 1, x - 45, y)
  await dito(page, 'move', 2, x + 45, y)
  expect(await larga()).toBeCloseTo(1.5, 1)
  await dito(page, 'move', 1, x - 90, y)
  await dito(page, 'move', 2, x + 90, y)
  expect(await larga()).toBeCloseTo(3, 1)
  await dito(page, 'up', 1, x - 90, y)
  await dito(page, 'up', 2, x + 90, y)

  // si sposta, ma non oltre il bordo
  const ferma = (await foto.boundingBox())!
  await dito(page, 'down', 3, x, y)
  await dito(page, 'move', 3, x + 40, y)
  expect((await foto.boundingBox())!.x).toBeCloseTo(ferma.x + 40, 0)
  await dito(page, 'move', 3, x + 40, y)
  for (let i = 0; i < 5; i++) {
    await dito(page, 'move', 3, x + 5, y)
    await dito(page, 'up', 3, x + 5, y)
    await dito(page, 'down', 3, x - 100, y)
    await dito(page, 'move', 3, x + 100, y)
  }
  expect((await foto.boundingBox())!.x).toBeLessThanOrEqual(prima.x + 1)
  await dito(page, 'up', 3, x + 100, y)

  // ingrandita, un tocco non la chiude; la X sì, e riaprendola è a misura normale
  await page.mouse.click(x, y)
  await page.waitForTimeout(300)
  await expect(grande).toBeVisible()
  const angolo = (await grande.locator('svg').boundingBox())!
  await page.mouse.click(angolo.x + 12, angolo.y + 12)
  await expect(grande).toBeHidden()
  await page.getByRole('button', { name: /^Ingrandisci/ }).click()
  await expect.poll(larga).toBeCloseTo(1, 1)
  await page.mouse.click(x, y)
  await expect(grande).toBeHidden()
})

test("nell'app installata si ingrandisce la foto, non la pagina", async ({ page }) => {
  const { name } = test.info().project
  test.skip(name !== 'telefono' || !!process.env.CI, 'i gesti si simulano solo in Chrome, sul telefono')
  await fingiApp(page)
  await apri(page)
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: /^Ingrandisci/ }).tap()
  const foto = page.getByRole('dialog').locator('img')
  await page.waitForTimeout(400) // la fine dell'apertura
  const prima = (await foto.boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  const pizzica = async (da: number, a: number) => {
    const dita = (d: number) => [-d, d].map((dx, id) => ({ x: 195 + dx, y: 420, id }))
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: dita(da) })
    for (let i = 1; i <= 10; i++)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: dita(da + ((a - da) * i) / 10) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await pizzica(30, 90)
  await expect.poll(async () => (await foto.boundingBox())!.width).toBeGreaterThan(prima.width * 2)
  await pizzica(120, 20)
  await expect.poll(async () => (await foto.boundingBox())!.width).toBeCloseTo(prima.width, 0)
  expect(await page.evaluate(() => visualViewport!.scale)).toBe(1)
  // alzando le dita non si è chiusa; un tocco solo la chiude
  await expect(foto).toBeVisible()
  await page.touchscreen.tap(195, 420)
  await expect(foto).toBeHidden()
})
