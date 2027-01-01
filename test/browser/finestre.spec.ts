import type { Locator } from '@playwright/test'
import { apri, apriSerie, collezioneAperta, expect, modificaSerie, sincronizzata, test } from './base'
import { misura } from './misure'

// Una finestra che cambia misura mentre la si usa sposta i pulsanti sotto il dito.
test.beforeEach(({ page }) => apri(page))

test('"Aggiungi" resta della stessa misura', async ({ page }) => {
  await apriSerie(page, 'bosco')
  await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  const m = await misura(f)
  await expect(f.getByRole('button', { name: 'Aggiungi alla collezione' })).toBeInViewport({ ratio: 1 })
  for (const e of ['Variant', 'Limited', 'Deluxe', 'Altra']) {
    await f.getByText(e, { exact: true }).click()
    expect.soft(await misura(f), e).toBe(m)
  }
  // sullo schermo di un iPhone sta tutto senza scorrere
  expect.soft(await f.evaluate((e) => e.scrollHeight - e.clientHeight), 'da scorrere').toBeLessThanOrEqual(0)
  // con l'avviso
  await f.getByLabel('Dal volume').fill('3')
  await f.getByLabel("Nome dell'edizione").fill('variant natale')
  await f.getByLabel("Nome dell'edizione").fill('Variant Natale')
  await expect(f.getByText('Hai già questo volume.')).toBeVisible()
  expect.soft(await misura(f), 'avviso').toBe(m)
  await f.getByText('Da comprare', { exact: true }).click()
  expect.soft(await misura(f), 'da comprare').toBe(m)
  await f.getByRole('radiogroup', { name: 'Cosa aggiungi?' }).getByText('Extra').click()
  await expect(f.getByLabel("Nome dell'extra")).toBeVisible()
  await expect(f.getByLabel('Dal volume')).toBeHidden()
  expect.soft(await misura(f), 'extra').toBe(m)
  await expect(f.getByRole('button', { name: 'Aggiungi agli extra' })).toBeInViewport({ ratio: 1 })
  // Invio aggiunge l'extra, non il volume rimasto nascosto
  await f.getByLabel("Nome dell'extra").fill('Fanbook')
  await page.keyboard.press('Enter')
  await expect(f).toBeHidden()
  await expect(page.getByRole('region', { name: 'Extra', exact: true }).getByRole('listitem')).toHaveText(['Fanbook'])
})

test("sul telefono l'avviso non copre il nome dell'edizione", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await apriSerie(page, 'eco')
  await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  const nonCopre = async (avviso: string) => {
    const a = (await f.getByText(avviso).boundingBox())!
    // la scritta, non tutta la riga della sua etichetta
    const fine = await f.getByText("Nome dell'edizione").evaluate((e) => {
      const r = document.createRange()
      r.selectNodeContents(e)
      return r.getBoundingClientRect().right
    })
    expect.soft(a.x, avviso).toBeGreaterThan(fine)
  }
  await f.getByText('Altra', { exact: true }).click()
  await f.getByLabel('Dal volume').fill('5')
  await f.getByLabel('Al volume', { exact: true }).fill('2')
  await nonCopre('I numeri sono invertiti.')
  await f.getByLabel('Dal volume').fill('1')
  await f.getByLabel("Nome dell'edizione").fill('Regular')
  await f.getByText('Da comprare', { exact: true }).click()
  await nonCopre('Ci sono già tutti.')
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

// Su iPhone il fuoco dato mentre la finestra si apre la fa scorrere, e il nome del campo finisce sotto l'intestazione.
test('aprendo un modulo sul telefono nessun campo ha già il fuoco', async ({ page }, info) => {
  const pc = info.project.name === 'pc' // lì fa risparmiare un clic
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  let f = page.getByRole('dialog', { name: 'Aggiungi serie' })
  await misura(f)
  const titolo = f.getByLabel('Titolo', { exact: true })
  await (pc ? expect(titolo) : expect(titolo).not).toBeFocused()
  await expect(f.getByText('Titolo', { exact: true })).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await collezioneAperta(page, 'Funko Pop')
  await page.getByRole('button', { name: 'Aggiungi Funko' }).click()
  f = page.getByRole('dialog', { name: 'Aggiungi Funko' })
  await misura(f)
  await (pc ? expect(f.getByLabel('Nome')) : expect(f.getByLabel('Nome')).not).toBeFocused()
})

test('un campo portato in vista mostra anche il suo nome', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 }) // quanto resta con la tastiera aperta
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi serie' })
  await misura(f)
  for (const nome of ['Editore', 'Titolo']) {
    const campo = f.getByLabel(nome, { exact: true })
    const testa = (await f.locator('header').boundingBox())!
    // il campo si vede appena sotto l'intestazione, che ne copre il nome
    const y = (await campo.boundingBox())!.y - testa.y - testa.height
    await f.evaluate((e, d) => e.scrollBy(0, d), y)
    await campo.focus()
    const etichetta = (await f.getByText(nome, { exact: true }).boundingBox())!
    const pulsante = (await f.getByRole('button', { name: 'Aggiungi', exact: true }).boundingBox())!
    expect.soft(etichetta.y, nome).toBeGreaterThanOrEqual(testa.y + testa.height)
    expect.soft(etichetta.y + etichetta.height, nome).toBeLessThan(pulsante.y)
  }
})

// Nell'app installata sull'iPhone la pagina arriva sotto ora e batteria: nel browser quello spazio è zero.
test("nell'app installata l'intestazione non copre il primo campo", async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'solo sul telefono il modulo occupa tutto lo schermo')
  const alto = 59
  await page.evaluate((n) => document.documentElement.style.setProperty('--alto', `${n}px`), alto)
  // iOS sfuma anche un po' sotto l'ora: i titoli stanno più in basso
  const libero = alto + 30
  const pagina = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  expect.soft(pagina.y, 'titolo della pagina').toBeGreaterThanOrEqual(libero)
  const controlla = async (finestra: string, campo: string) => {
    await page.getByRole('button', { name: finestra }).click()
    const f = page.getByRole('dialog', { name: finestra })
    await misura(f)
    const testa = (await f.locator('header').boundingBox())!
    const titolo = (await f.getByRole('heading', { name: finestra }).boundingBox())!
    const etichetta = (await f.getByText(campo, { exact: true }).boundingBox())!
    expect.soft(titolo.y, `${finestra}: titolo sotto l'ora`).toBeGreaterThanOrEqual(libero)
    expect.soft(etichetta.y, `${finestra}: nome del campo`).toBeGreaterThanOrEqual(testa.y + testa.height)
    // scorrendo l'intestazione resta ferma
    await f.evaluate((e) => e.scrollBy(0, 200))
    expect.soft((await f.locator('header').boundingBox())!.y, `${finestra}: scorrendo`).toBe(testa.y)
    await page.keyboard.press('Escape')
    await expect(f).toBeHidden()
  }
  await controlla('Aggiungi serie', 'Titolo')
  await collezioneAperta(page, 'Funko Pop')
  await controlla('Aggiungi Funko', 'Nome')
})

test('un errore nel primo campo si vede anche con il modulo scorso in basso', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 })
  for (const [collezione, finestra, campo, testo, errore] of [
    ['Manga', 'Aggiungi serie', 'Titolo', 'bosco', 'Questa serie è già nella collezione.'],
    ['LEGO', 'Aggiungi set', 'Nome', '', 'Scrivi il nome.'],
  ]) {
    await collezioneAperta(page, collezione)
    await page.getByRole('button', { name: finestra }).click()
    const f = page.getByRole('dialog', { name: finestra })
    await misura(f)
    await f.getByLabel(campo, { exact: true }).fill(testo)
    await f.evaluate((e) => e.scrollTo(0, e.scrollHeight))
    await expect(f.getByLabel(campo, { exact: true })).not.toBeInViewport()
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f.getByText(errore)).toBeInViewport({ ratio: 1 })
    await expect(f.getByLabel(campo, { exact: true })).toBeFocused()
    await page.reload()
  }
})

test("chiudendo una finestra la tastiera riparte dal pulsante che l'aveva aperta", async ({ page }) => {
  const filtri = page.getByRole('button', { name: 'Filtri' })
  await filtri.press('Enter')
  await expect(page.getByLabel('Ordina')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(filtri).toBeFocused()

  await apriSerie(page, 'eco')
  const modifica = page.getByRole('button', { name: 'Modifica', exact: true })
  await modifica.press('Enter')
  const f = page.getByRole('dialog', { name: 'Modifica serie' })
  await misura(f)
  await page.keyboard.press('Escape')
  await expect(f).toBeHidden()
  await expect(modifica).toBeFocused()

  const foto = page.getByRole('button', { name: /^Ingrandisci la foto/ })
  await foto.press('Enter')
  const aperta = page.getByRole('dialog', { name: /^Foto di/ })
  await expect(aperta).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(aperta).toBeHidden()
  await expect(foto).toBeFocused()

  // anche se la finestra ha preso il posto di un'altra
  const volume = page.getByRole('button', { name: /^Volume 1:/ })
  await volume.press('Enter')
  await page.getByRole('button', { name: 'Cambia nome a Variant' }).press('Enter')
  const nome = page.getByRole('dialog', { name: "Volume 1: modifica l'edizione" })
  await misura(nome)
  await page.keyboard.press('Escape')
  await expect(nome).toBeHidden()
  await expect(volume).toBeFocused()
})

test('nei moduli le spiegazioni stanno sotto la casella, non dentro', async ({ page }) => {
  const controlla = async (f: Locator, campo: string, spiegazione: string) => {
    await misura(f)
    await expect(f.locator('[placeholder]:not([placeholder=""])')).toHaveCount(0)
    const casella = (await f.getByLabel(campo, { exact: true }).boundingBox())!
    const testo = (await f.getByText(spiegazione).boundingBox())!
    expect(testo.y, campo).toBeGreaterThanOrEqual(casella.y + casella.height)
  }
  await controlla(await modificaSerie(page, 'eco'), 'Altri titoli', 'Servono solo a trovarla con la ricerca.')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await f.getByRole('radiogroup', { name: 'Cosa aggiungi?' }).getByText('Extra').click()
  await controlla(f, "Nome dell'extra", 'Ad esempio un fanbook o un box')
  await page.keyboard.press('Escape')
  await collezioneAperta(page, 'Funko Pop')
  await page.getByRole('button', { name: 'Aggiungi Funko' }).click()
  await controlla(page.getByRole('dialog', { name: 'Aggiungi Funko' }), 'Edizione', 'Vuota se è una regular.')
})

test('con la memoria piena lo si dice, e un modulo resta aperto con ciò che si è scritto', async ({
  context,
  github,
}) => {
  // un'altra pagina: in quella della prova ogni errore la farebbe fallire, e qui l'errore è voluto
  const page = await context.newPage()
  await apri(page)
  await apriSerie(page, 'alba')
  await page.evaluate(() => {
    const vera = Storage.prototype.setItem
    Object.assign(window, { libera: () => (Storage.prototype.setItem = vera) })
    Storage.prototype.setItem = function (k, v) {
      if (k === 'manga' && v !== localStorage.getItem(k)) throw new DOMException('piena', 'QuotaExceededError')
      vera.call(this, k, v)
    }
  })
  const avviso = page.getByRole('dialog', { name: 'Modifica non salvata' })
  await page.getByRole('button', { name: 'Aggiungi il volume 5' }).click()
  await expect(avviso).toContainText("La collezione è rimasta com'era")
  await avviso.getByRole('button', { name: 'Ho capito' }).click()
  await expect(avviso).toBeHidden()
  await expect(page.getByRole('button', { name: 'Aggiungi il volume 5' })).toBeVisible()
  await expect(page.locator('#stato')).toHaveText('Sincronizzato')

  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog', { name: 'Modifica serie' })
  await f.getByLabel('Editore').fill('Editore Tre')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(avviso).toBeVisible()
  // Esc chiude solo l'avviso
  await page.keyboard.press('Escape')
  await expect(avviso).toBeHidden()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(f.getByLabel('Editore')).toHaveValue('Editore Tre')
  await page.evaluate(() => (window as unknown as { libera: () => void }).libera())
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  await sincronizzata(page)
  expect(github.dati.serie.alba.editore).toBe('Editore Tre')
  await page.close()
})
