import { collezione, oggetti, apri, CHIAVE, expect, schede, test, vista } from './base'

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
  await expect(page.locator('#stato')).toHaveText('Solo su questo dispositivo')
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  await page.getByRole('dialog').getByLabel('Titolo', { exact: true }).fill('Prova')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Prova' })).toBeVisible()
  await page.reload()
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(1)
  expect(github.scritture).toBe(0)
})

test('dalle impostazioni si collega GitHub', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  await page.getByRole('link', { name: 'Collega GitHub' }).click()
  await page.getByLabel('Chiave di accesso', { exact: true }).fill(CHIAVE)
  await page.getByRole('button', { name: 'Collega' }).click()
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
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), a).toBeLessThanOrEqual(0)
  }
})

test('cambiando la chiave si può tornare indietro', async ({ page }) => {
  await apri(page)
  await page.route('https://api.github.com/**', (r) =>
    r.fulfill({ status: 401, headers: { 'access-control-allow-origin': '*' }, json: {} }),
  )
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Sincronizza ora' }).click()
  const nuova = page.getByRole('link', { name: 'Inserisci una nuova chiave' })
  const campo = page.getByLabel('Chiave di accesso', { exact: true })
  for (const torna of [() => page.goBack(), () => page.getByRole('button', { name: 'Annulla' }).click()]) {
    await nuova.click()
    await expect(campo).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continua senza GitHub' })).toHaveCount(0)
    await torna()
    await expect(page.getByRole('heading', { level: 1, name: 'Impostazioni' })).toBeVisible()
    await expect(nuova).toBeVisible()
  }
})
