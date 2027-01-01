import { apri, expect, test, vista } from './base'

// Le altre prove nascondono le barre di scorrimento, e questo difetto non si vedrebbe. Vale solo per il PC: sul
// telefono la barra sta sopra la pagina.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test('la barra di scorrimento che sparisce non sposta la pagina', async ({ page, github }, info) => {
  test.skip(info.project.name !== 'pc', 'sul telefono la barra non occupa spazio')
  github.altroDispositivo((d) => {
    for (let i = 0; i < 60; i++) d.serie['x' + i] = { ...d.serie.drago, titolo: 'Serie ' + i, t: Date.now() }
  })
  await apri(page)
  const titolo = page.getByRole('heading', { level: 1 })
  const x = async () => Math.round((await titolo.boundingBox())!.x * 10) / 10
  const scheda = () =>
    page
      .getByRole('list', { name: 'Serie' })
      .getByRole('link')
      .nth(4)
      .evaluate((e) => {
        const { x, y, width } = e.getBoundingClientRect()
        return [x, y, width]
      })
  for (const width of [900, 1280, 1600, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await vista(page, 'Collezione')
    await expect(titolo).toHaveText('Collezione')
    // altrimenti la prova riuscirebbe sempre
    expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBeGreaterThan(5)
    const prima = { x: await x(), scheda: await scheda() }
    await page.getByRole('button', { name: 'Aggiungi serie' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect.soft(await scheda(), `${width}, finestra aperta`).toEqual(prima.scheda)
    // la striscia della barra si scurisce con il resto
    const colori = await page.evaluate(() =>
      [document.documentElement, document.body].map((e) => getComputedStyle(e).backgroundColor),
    )
    expect.soft(colori[0]).not.toBe(colori[1])
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await vista(page, 'Impostazioni')
    await expect(titolo).toHaveText('Impostazioni')
    expect.soft(await x(), `${width}, pagina corta`).toBe(prima.x)
  }
})
