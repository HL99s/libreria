import { apri, expect, test, vista } from './base'

// Su iPhone, se la pagina è più corta dello schermo, la barra in basso si sposta verso l'alto. Il difetto si vede
// solo sul dispositivo: qui si controlla la condizione che lo evita.
test('ogni pagina riempie lo schermo, anche con poco contenuto', async ({ page, github }) => {
  github.dati = { versione: 1, serie: {} }
  await apri(page)
  for (const nome of ['Collezione', 'Da comprare', 'Riepilogo', 'Impostazioni']) {
    await vista(page, nome)
    await expect(page.getByRole('navigation').getByRole('link', { name: nome, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    const manca = await page.evaluate(() => window.innerHeight - document.body.getBoundingClientRect().height)
    expect.soft(manca, nome).toBeLessThanOrEqual(0)
  }
})
