import {
  apri,
  cerca,
  collezione,
  collezioneAperta,
  expect,
  messaggio,
  oggetti,
  sincronizzata,
  test,
  vista,
} from './base'
import type { Page } from '@playwright/test'

const voci = (page: Page) => page.getByRole('list', { name: 'Oggetti' }).getByRole('listitem')
const inFile = (testo: string) => Object.values(JSON.parse(testo).oggetti) as { nome: string }[]

test.describe('con una collezione', () => {
  test.beforeEach(async ({ page, github }) => {
    github.dati = { ...collezione(), oggetti: oggetti() }
    await apri(page)
  })

  test('ogni collezione mostra solo il suo, e tornando si ritrova quella aperta', async ({ page, github }) => {
    await collezioneAperta(page, 'Funko Pop')
    await expect(voci(page)).toHaveText([/Astronauta.*n\. 12 · Spazio · Chase/, /Bardo.*n\. 105/]) // non quello da comprare
    await expect(page.locator('#quante')).toHaveText('2 Funko Pop')
    await cerca(page, '#12')
    await expect(voci(page)).toHaveCount(1)
    await vista(page, 'Riepilogo')
    await vista(page, 'Collezione')
    await expect(page.getByRole('searchbox')).toHaveValue('#12')
    await collezioneAperta(page, 'LEGO')
    await expect(page.getByRole('searchbox')).toHaveValue('')
    await expect(voci(page)).toHaveCount(2)
    await expect(page.locator('#quante')).toHaveText('2 set · 1500 pezzi')
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Collezione' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(github.scritture).toBe(0)
  })

  test("passando da una collezione all'altra la scelta resta ferma sotto il dito", async ({ page }) => {
    const scelta = page.getByRole('radiogroup', { name: 'Quale collezione' })
    const prima = await scelta.boundingBox()
    for (const nome of ['Light novel', 'Funko Pop', 'LEGO']) {
      await collezioneAperta(page, nome)
      expect(await scelta.boundingBox(), nome).toEqual(prima)
    }
  })

  test('si aggiunge, si modifica e si elimina', async ({ page, github }) => {
    await collezioneAperta(page, 'LEGO')
    await page.getByRole('button', { name: 'Aggiungi set' }).click()
    let f = page.getByRole('dialog', { name: 'Aggiungi set' })
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f).toContainText('Scrivi il nome.')
    await f.getByLabel('Nome').fill('faro')
    await f.getByLabel('Numero').fill('10001')
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f).toContainText('È già nella collezione.')
    await f.getByLabel('Nome').fill('Molo')
    await f.getByLabel('Pezzi').fill('250')
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f).toBeHidden()
    await expect(voci(page)).toHaveCount(3)

    await voci(page).filter({ hasText: 'Molo' }).getByRole('button').click()
    f = page.getByRole('dialog', { name: 'Molo' })
    await f.getByLabel('Note').fill('In vetrina')
    await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
    await f.getByRole('button', { name: 'Salva' }).click()
    await expect(f).toBeHidden()
    await expect(voci(page).filter({ hasText: 'Molo' }).locator('img')).toHaveCount(1)

    await voci(page).filter({ hasText: 'Gru' }).getByRole('button').click()
    await page.getByRole('dialog', { name: 'Gru' }).getByRole('button', { name: 'Elimina' }).click()
    await expect(voci(page)).toHaveCount(2)
    await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
    await expect(voci(page)).toHaveCount(3)
    await sincronizzata(page)
    expect(inFile(github.file['lego.json'].testo).find((o) => o.nome === 'Molo')).toMatchObject({
      numero: '10001',
      pezzi: 250,
      note: 'In vetrina',
      cop: github.copertine[0],
    })
    expect(inFile(github.file['funko.json'].testo)).toHaveLength(3)
  })

  test('da comprare: resta al suo posto e un doppio tocco vale uno', async ({ page, github }) => {
    await vista(page, 'Da comprare')
    const elenco = page.getByRole('list', { name: 'Funko Pop da comprare' })
    await elenco.getByRole('button', { name: 'Segna come comprato: Cuoco' }).dblclick()
    const preso = elenco.getByRole('button', { name: 'Comprato, tocca per annullare: Cuoco' })
    await expect(preso).toBeVisible()
    await page.waitForTimeout(600)
    await preso.click()
    await page.waitForTimeout(600)
    await elenco.getByRole('button', { name: 'Segna come comprato: Cuoco' }).click()
    await vista(page, 'Collezione')
    await vista(page, 'Da comprare')
    await expect(elenco).toBeHidden()
    await sincronizzata(page)
    const cuoco = github.dati.oggetti!.cuoco
    expect(cuoco).not.toHaveProperty('cercato')
    expect(cuoco.aggiunta).toBe(new Date().toLocaleDateString('sv', { timeZone: 'Europe/Rome' }))
  })

  test('sono anche in riepilogo e cronologia', async ({ page }) => {
    await vista(page, 'Riepilogo')
    await expect(page.locator('main dl').first()).toContainText('Funko Pop2')
    await expect(page.locator('main dl').first()).toContainText('set LEGO2')
    await vista(page, 'Cronologia')
    const mese = page.getByRole('region', { name: 'febbraio 2027' })
    await expect(mese).toContainText('1 Funko Pop · 1 LEGO')
    await mese.getByRole('link', { name: /Gru/ }).click()
    await expect(page.getByRole('radio', { name: 'LEGO' })).toBeChecked()
    await expect(voci(page)).toHaveText([/Gru/])
  })

  test('la scheda resta della stessa misura', async ({ page }) => {
    await collezioneAperta(page, 'Funko Pop')
    await voci(page).first().getByRole('button').click()
    const f = page.getByRole('dialog', { name: 'Astronauta' })
    await expect(f.getByRole('button', { name: 'Salva' })).toBeInViewport({ ratio: 1 })
    await page.waitForTimeout(400) // la fine dell'apertura
    const prima = await f.boundingBox()
    await f.getByText('Da comprare', { exact: true }).click()
    await f.getByLabel('Nome').fill('')
    await f.getByRole('button', { name: 'Salva' }).click()
    await expect(f).toContainText('Scrivi il nome.')
    expect(await f.boundingBox()).toEqual(prima)
  })
})

test('un elenco incollato si controlla prima di aggiungerlo, e si può annullare', async ({ page, github }) => {
  await apri(page)
  await collezioneAperta(page, 'Funko Pop')
  await page.getByRole('button', { name: 'Incolla un elenco' }).click()
  const f = page.getByRole('dialog', { name: 'Incolla un elenco' })
  const aggiungi = f.getByRole('button', { name: /^Aggiungi/ })
  await expect(aggiungi).toBeDisabled()
  await f.getByRole('textbox').fill('Bardo #105\nAstronauta 12\nBardo 105\nCuoco')
  await expect(f.getByRole('list', { name: 'Anteprima' }).getByRole('listitem')).toHaveText([
    '105Bardo',
    '12Astronauta',
    'nessunoCuoco',
  ])
  await expect(f.getByRole('status')).toHaveText('Da aggiungere: 3 · già presenti o ripetuti: 1 · senza numero: 1')
  await expect(aggiungi).toBeInViewport({ ratio: 1 })
  await aggiungi.click()
  await expect(voci(page)).toHaveCount(3)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText('Questa collezione è vuota.')).toBeVisible()
  await sincronizzata(page)
  expect(github.scritture).toBeGreaterThan(0)
  expect(Object.keys(github.file)).toEqual(['collezione.json', 'novel.json', 'funko.json'])
})
