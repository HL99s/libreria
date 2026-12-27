import { apri, apriSerie, collezione, expect, modificaSerie, schede, sincronizzata, test } from './base'

async function aggiungi(page: import('@playwright/test').Page, n: string) {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  await page.getByLabel('Volume numero').fill(n)
  await page.getByRole('dialog').getByRole('button', { name: 'Salva' }).click()
}

test('unisce le modifiche di due dispositivi', async ({ page, github }) => {
  await apri(page)
  github.primaDiScrivere = () =>
    github.altroDispositivo((d) => {
      d.serie.alba.vol[8] = [1, Date.now()]
    })
  await aggiungi(page, '7')
  await expect(schede(page)).toContainText('Ho 1-4, 7-8', { timeout: 10_000 })
  await sincronizzata(page)
  expect(Object.keys(github.dati!.serie.alba.vol)).toEqual(['1', '2', '3', '4', '7', '8'])
})

test('una scheda aperta non annulla ciò che arriva da un altro dispositivo', async ({ page, github }) => {
  await apri(page)
  const arriva = async (n: number) => {
    github.altroDispositivo((d) => {
      d.serie.alba.vol[n] = [1, Date.now()]
      d.serie.alba.ed = { ...d.serie.alba.ed, [`1|Limited ${n}`]: [1, Date.now()] }
    })
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await expect(schede(page).filter({ hasText: 'Alba' })).toContainText(`1-4, ${n === 8 ? '8' : '8, 10'}`)
    await sincronizzata(page)
  }
  const f = await modificaSerie(page, 'alba')
  await arriva(8)
  await f.getByLabel('Editore').fill('Editore Tre')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(schede(page)).toContainText('Editore Tre')
  await expect(schede(page)).toContainText('Ho 1-4, 8')

  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await arriva(10)
  await page.getByRole('dialog').getByRole('button', { name: 'Variant' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByRole('button', { name: 'Volume 1: Regular, Limited 10, Limited 8, Variant' })).toBeVisible()
})

test('due schede del browser non si sovrascrivono', async ({ page, context }) => {
  await context.addInitScript((d) => {
    localStorage.setItem('soloQui', '1')
    if (!localStorage.getItem('manga')) localStorage.setItem('manga', d)
  }, JSON.stringify(collezione()))
  const altra = await context.newPage()
  await page.goto('/')
  await altra.goto('/')
  await aggiungi(page, '6')
  await expect(altra.locator('#lista')).toContainText('Ho 1-4, 6')
  await aggiungi(altra, '8')
  await expect(schede(page)).toContainText('Ho 1-4, 6, 8')
  await page.reload()
  await expect(page.locator('#lista')).toContainText('Ho 1-4, 6, 8')
})

test('senza rete conserva la modifica e la invia dopo', async ({ page, github, context }) => {
  await apri(page)
  await context.setOffline(true)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await aggiungi(page, '7')
  await expect(page.locator('#stato')).toHaveText('Senza rete · da inviare', { timeout: 10_000 })
  await page.unroute('https://api.github.com/**')
  await github.collega(page)
  await context.setOffline(false)
  await sincronizzata(page)
  expect(github.dati!.serie.alba.vol[7][0]).toBe(1)
})

test('non sovrascrive un file rovinato', async ({ page, github }) => {
  github.grezzo = '{rotto'
  await page.addInitScript(() => localStorage.setItem('chiave', 'chiave_buona'))
  await page.goto('/')
  await expect(page.locator('#stato')).toHaveText('File dei dati illeggibile')
  expect(github.scritture).toBe(0)
})
