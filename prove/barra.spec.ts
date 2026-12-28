import { apri, expect, test, vista } from './base'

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
