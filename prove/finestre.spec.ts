import type { Locator } from '@playwright/test'
import { apri, apriSerie, expect, modificaSerie, test } from './base'

// Una finestra che cambia misura mentre la si usa sposta i pulsanti sotto il dito.
async function misura(l: Locator) {
  await expect(l).toBeVisible()
  let prima = ''
  // aspetta la fine dell'apertura
  await expect(async () => {
    const ora = JSON.stringify(await l.boundingBox())
    const ferma = ora === prima
    prima = ora
    expect(ferma).toBe(true)
  }).toPass()
  return prima
}

test.beforeEach(({ page }) => apri(page))

test('"Aggiungi" resta della stessa misura', async ({ page }) => {
  await apriSerie(page, 'bosco')
  await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  const m = await misura(f)
  await expect(f.getByRole('button', { name: 'Aggiungi alla collezione' })).toBeInViewport({ ratio: 1 })
  for (const e of ['Variant', 'Limited', 'Deluxe', 'Box', 'Altra']) {
    await f.getByText(e, { exact: true }).click()
    expect.soft(await misura(f), e).toBe(m)
  }
  // sullo schermo di un iPhone sta tutto senza scorrere
  expect.soft(await f.evaluate((e) => e.scrollHeight - e.clientHeight), 'da scorrere').toBeLessThanOrEqual(0)
  // con l'avviso
  await f.getByLabel('Numero del volume').fill('3')
  await f.getByLabel("Nome dell'edizione").fill('variant natale')
  await f.getByLabel("Nome dell'edizione").fill('Variant Natale')
  await expect(f.getByText('Hai già questo volume.')).toBeVisible()
  expect.soft(await misura(f), 'avviso').toBe(m)
  await f.getByText('Da comprare', { exact: true }).click()
  expect.soft(await misura(f), 'da comprare').toBe(m)
  await f.getByRole('radiogroup', { name: 'Cosa aggiungi?' }).getByText('Extra').click()
  await expect(f.getByLabel("Nome dell'extra")).toBeVisible()
  await expect(f.getByLabel('Numero del volume')).toBeHidden()
  expect.soft(await misura(f), 'extra').toBe(m)
  await expect(f.getByRole('button', { name: 'Aggiungi agli extra' })).toBeInViewport({ ratio: 1 })
  // Invio aggiunge l'extra, non il volume rimasto nascosto
  await f.getByLabel("Nome dell'extra").fill('Fanbook')
  await page.keyboard.press('Enter')
  await expect(f).toBeHidden()
  await expect(page.getByRole('region', { name: 'Extra', exact: true }).getByRole('listitem')).toHaveText(['Fanbook'])
})

test("un'altra edizione e il cambio di nome restano della stessa misura", async ({ page }) => {
  await apriSerie(page, 'eco')
  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await page.getByRole('button', { name: "Aggiungi un'altra edizione" }).click()
  const nuova = page.getByRole('dialog', { name: "Volume 1: aggiungi un'edizione" })
  const m = await misura(nuova)
  for (const e of ['Regular', 'Altra']) {
    await nuova.getByText(e, { exact: true }).click()
    expect.soft(await misura(nuova), e).toBe(m)
  }
  await page.keyboard.press('Escape')
  await expect(nuova).toBeHidden()

  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await page.getByRole('button', { name: 'Cambia nome a Variant' }).click()
  const nome = page.getByRole('dialog', { name: "Volume 1: modifica l'edizione" })
  const n = await misura(nome)
  await nome.getByLabel("Nome dell'edizione").fill('limited')
  await expect(nome.getByText('Hai già questa edizione.')).toBeVisible()
  expect(await misura(nome)).toBe(n)
})

test('la scheda della serie resta della stessa misura', async ({ page }) => {
  const f = await modificaSerie(page, 'eco')
  const m = await misura(f)
  await expect(f.getByRole('button', { name: 'Salva' })).toBeInViewport({ ratio: 1 })
  await f.getByLabel('Titolo', { exact: true }).fill('')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f.getByText('Scrivi il titolo.')).toBeVisible()
  expect.soft(await misura(f), 'errore').toBe(m)
  await f.getByRole('button', { name: 'Togli', exact: true }).click()
  expect.soft(await misura(f), 'copertina').toBe(m)
})
