import { apri, apriSerie, cerca, collezione, expect, modificaSerie, schede, sincronizzata, test, vista } from './base'

test.beforeEach(({ page }) => apri(page))

test('filtri', async ({ page }) => {
  const filtro = (nome: string) =>
    page.getByRole('group', { name: 'Filtri' }).getByRole('button', { name: nome, exact: true })
  await expect(page.locator('#quante')).toHaveText('5 serie')
  await filtro('Complete').click()
  await expect(schede(page)).toHaveText([/Bosco.*Completa · 1 speciale/])
  await vista(page, 'Da comprare')
  await vista(page, 'Collezione')
  await expect(filtro('Complete')).toHaveAttribute('aria-pressed', 'true')
  await filtro('Complete').click()
  await filtro('Novel').click()
  await expect(schede(page)).toHaveText([/Cometa/])
  await filtro('Manga').click()
  await expect(schede(page)).toHaveCount(4)
  await cerca(page, 'niente')
  await expect(page.getByText('Nessuna serie trovata con questi filtri.')).toBeVisible()
})

test('ricerca', async ({ page }) => {
  await cerca(page, 'paper dragon')
  await expect(schede(page)).toHaveText([/Drago di carta/])
  await cerca(page, 'editore due')
  await expect(schede(page)).toHaveCount(2)
  await cerca(page, 'natale')
  await expect(schede(page)).toHaveText([/trovata per: 3 Variant Natale/])
  // l'unica trovata si apre da sola e si può chiudere
  await expect(page.getByRole('button', { name: 'Modifica serie' })).toBeVisible()
  await page.getByRole('button', { name: /^Bosco/ }).click()
  await expect(page.getByRole('button', { name: 'Modifica serie' })).toBeHidden()
})

test('ordine, ricordato alla riapertura', async ({ page }) => {
  const primo = schede(page).first()
  await expect(primo).toContainText('Alba')
  await page.getByLabel('Ordina').selectOption('per data di aggiunta')
  await expect(schede(page).last()).toContainText('Cometa')
  await page.reload()
  await expect(page.getByLabel('Ordina')).toHaveValue('aggiunta')
})

test('edizioni di un volume', async ({ page, github }) => {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Volume 1: Regular' }).click()
  const f = page.getByRole('dialog')
  await expect(f).toBeVisible()
  await expect(f).toContainText('In libreria dal 14 novembre 2023')
  await f.getByRole('button', { name: 'Variant' }).first().click()
  await expect(f.getByLabel('Edizioni che ho')).toHaveValue('Regular, Variant')
  await f.getByLabel('Edizioni da comprare').fill('box')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  await expect(page.getByRole('button', { name: 'Volume 1: Regular, Variant' })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.alba).toMatchObject({
    ed: { '1|Variant': [1, expect.any(Number)] },
    cerca: { '1|Box': [1, expect.any(Number)] },
  })
})

test('volume aggiunto con "+"', async ({ page }) => {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  const f = page.getByRole('dialog')
  await expect(f).toBeVisible()
  await f.getByLabel('Volume numero').fill('5')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(schede(page)).toContainText('Ho 1-5')
  await vista(page, 'Riepilogo')
  await expect(page.locator('section', { hasText: 'Ultimi aggiunti' }).last()).toContainText("Alba d'acciaio 5")
})

test('da comprare: segna comprato e annulla', async ({ page }) => {
  await vista(page, 'Da comprare')
  const eco = page.getByRole('button', { name: 'Segna comprato: volume 2 Regular' })
  await expect(page.getByRole('button', { name: /Segna comprato/ })).toHaveCount(4)
  await eco.click()
  await expect(eco).toBeHidden()
  await expect(page.locator('#avviso')).toContainText('Eco 2 comprato')
  await page.locator('#avviso').getByRole('button', { name: 'Annulla' }).click()
  await expect(eco).toBeVisible()
})

test('serie nuova, controlli ed eliminazione', async ({ page, github }) => {
  await page.getByRole('button', { name: 'Aggiungi una serie' }).click()
  const f = page.getByRole('dialog')
  const titolo = f.getByLabel('Titolo', { exact: true })
  await titolo.fill('BOSCO')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f.getByRole('alert')).toHaveText("Questa serie c'è già.")
  await titolo.fill('Zefiro')
  await f.getByLabel('Volumi regular che ho').fill('uno')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f.getByRole('alert')).toContainText('Scrivi i volumi così')
  await f.getByLabel('Volumi regular che ho').fill('1-3')
  await f.getByLabel('Uscita del prossimo volume').fill('2090-01-02')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(schede(page).last()).toContainText('Ho 1-3')
  await vista(page, 'Uscite')
  await expect(schede(page)).toHaveText([/Zefiro.*2 gennaio 2090/])
  await vista(page, 'Collezione')

  await (await modificaSerie(page, 'zefiro')).getByRole('button', { name: 'Elimina' }).click()
  await cerca(page, '')
  await expect(schede(page)).toHaveCount(5)
  await page.locator('#avviso').getByRole('button', { name: 'Annulla' }).click()
  await expect(schede(page)).toHaveCount(6)
  await sincronizzata(page)
  const { alba, bosco, eco } = github.dati!.serie
  expect({ alba, bosco, eco }).toEqual((({ alba, bosco, eco }) => ({ alba, bosco, eco }))(collezione().serie))
})

test('la finestra si chiude con Esc e si riapre', async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    const f = await modificaSerie(page, 'alba')
    await page.keyboard.press('Escape')
    await expect(f).toBeHidden()
  }
})

test('riepilogo', async ({ page }) => {
  await vista(page, 'Riepilogo')
  const sezione = (t: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: t }) })
  await expect(page.locator('#lista section').first()).toHaveText(
    '5serie11volumi diversi13copie in tutto3edizioni speciali1serie complete4da comprare',
  )
  await expect(sezione('Copie per edizione').getByRole('listitem')).toHaveText(['Regular10', 'Variant2', 'Limited1'])
  await expect(sezione('Serie per editore').getByRole('listitem')).toHaveText(['Editore Due2', 'Editore Uno1'])
  // le importazioni non contano come aggiunte
  await expect(sezione('Ultimi aggiunti')).toHaveCount(0)
})
