import { apri, expect, test } from './base'

const CONDIZIONE = '(display-mode:standalone)'

for (const app of [true, false])
  test(`due dita ${app ? "non ingrandiscono nell'app installata" : 'ingrandiscono nel browser'}`, async ({ page }) => {
    const { name } = test.info().project
    test.skip(name !== 'telefono' || !!process.env.CI, 'i gesti si simulano solo in Chrome, sul telefono')
    // Chrome non sa fingersi un'app installata: si fa valere sempre la regola scritta per quel caso
    if (app)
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
      if (!app) return expect.poll(scala).toBeGreaterThan(1.2)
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
