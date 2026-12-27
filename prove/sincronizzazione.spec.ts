import { apri, apriSerie, expect, schede, sincronizzata, test } from './base'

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
