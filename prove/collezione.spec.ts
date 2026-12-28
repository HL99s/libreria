import {
  aggiungiVolume,
  apri,
  apriSerie,
  cerca,
  collezione,
  expect,
  messaggio,
  modificaSerie,
  schede,
  sincronizzata,
  test,
  vista,
} from './base'

test.beforeEach(({ page }) => apri(page))

test("filtri, che restano passando a un'altra pagina", async ({ page }) => {
  const quante = page.locator('#quante')
  await expect(quante).toHaveText('5 serie · 13 volumi')
  await page.getByText('Complete', { exact: true }).click()
  await expect(schede(page)).toHaveText([/completa · 3.*Bosco/])
  await vista(page, 'Da comprare')
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(1)
  await page.getByText('Da finire', { exact: true }).click()
  await expect(schede(page)).toHaveText([/2 volumi.*Drago/])
  await expect(quante).toHaveText('1 serie · 2 volumi') // segue i filtri
  await page.getByText('Tutte', { exact: true }).click()

  await page.getByRole('button', { name: 'Filtri' }).click()
  const tipo = page.getByRole('radiogroup', { name: 'Tipo' })
  await tipo.getByText('Novel', { exact: true }).click()
  await expect(schede(page)).toHaveText([/Cometa.*Novel/])
  await tipo.getByText('Manga', { exact: true }).click()
  await expect(schede(page)).toHaveCount(4)
  await page.getByLabel('Solo con edizioni speciali').check()
  await expect(schede(page)).toHaveCount(2)
  await page.getByLabel('Solo con un volume').check()
  await expect(schede(page)).toHaveText([/Eco/])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Filtri (3)' })).toBeVisible()
  await cerca(page, 'niente')
  await expect(page.getByText('Nessuna serie trovata.')).toBeVisible()
  await page.getByRole('button', { name: 'Togli ricerca e filtri' }).click()
  await expect(quante).toHaveText('5 serie · 13 volumi')
})

test('ricerca, che resta tornando indietro', async ({ page }) => {
  await cerca(page, 'paper dragon')
  await expect(schede(page)).toHaveText([/Drago di carta/])
  await cerca(page, 'editore due')
  await expect(schede(page)).toHaveCount(2)
  await cerca(page, 'natale')
  await expect(schede(page)).toHaveText([/Trovata per: 3 Variant Natale/])
  await schede(page).getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Bosco' })).toBeVisible()
  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('natale')
  await expect(schede(page)).toHaveCount(1)
})

test('la ricerca non perde lettere scrivendo in fretta', async ({ page }) => {
  await page.getByRole('searchbox').pressSequentially('bosco variant natale')
  await expect(page.getByRole('searchbox')).toHaveValue('bosco variant natale')
  await expect(schede(page)).toHaveCount(1)
})

test('ordine, ricordato alla riapertura', async ({ page }) => {
  await expect(schede(page).first()).toContainText('Alba')
  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByLabel('Ordina').selectOption('per data di aggiunta')
  await expect(schede(page).last()).toContainText('Cometa')
  await page.reload()
  await expect(schede(page).last()).toContainText('Cometa')
})

test('sulla copertina contano ogni edizione e gli extra, tranne il box', async ({ page, github }) => {
  await cerca(page, 'eco')
  await expect(schede(page)).toHaveText([/3 volumi.*Eco/])
  github.altroDispositivo((d) => {
    d.serie.eco.ed!['|Fanbook'] = [1, Date.now()]
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(schede(page)).toHaveText([/4 volumi.*Eco/])
  // nella pagina della serie gli extra stanno con le edizioni speciali, prima dei pulsanti
  await schede(page).getByRole('link').click()
  const extra = page.getByRole('region', { name: 'Extra' })
  await expect(extra.getByRole('listitem')).toHaveText(['Box', 'Fanbook'])
  const y = async (l: typeof extra) => (await l.boundingBox())!.y
  expect(await y(extra)).toBeGreaterThanOrEqual(await y(page.getByRole('region', { name: 'Edizioni speciali' })))
  expect(await y(extra)).toBeLessThan(await y(page.getByRole('button', { name: 'Aggiungi un volume' })))
})

test('edizioni di un volume', async ({ page, github }) => {
  await apriSerie(page, 'alba')
  const volume = page.getByRole('dialog', { name: 'Volume 1', exact: true })
  const nuova = page.getByRole('dialog', { name: "Volume 1: aggiungi un'edizione" })
  const apriNuova = async () => {
    await page.getByRole('button', { name: /^Volume 1:/ }).click()
    await expect(volume).toBeVisible()
    await volume.getByRole('button', { name: "Aggiungi un'altra edizione" }).click()
    await expect(volume).toBeHidden()
    await expect(nuova).toBeVisible()
  }
  await page.getByRole('button', { name: 'Volume 1: Regular' }).click()
  await expect(volume).toContainText('Dal 14 novembre 2023')
  await page.keyboard.press('Escape')
  await expect(volume).toBeHidden()
  // propone la prima edizione che manca
  await apriNuova()
  await nuova.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(page.getByRole('button', { name: 'Volume 1: Regular, Variant' })).toBeVisible()
  await apriNuova()
  await nuova.getByRole('radiogroup', { name: 'Dove la aggiungi?' }).getByText('Da comprare').click()
  await nuova.getByText('Altra', { exact: true }).click()
  await nuova.getByLabel("Nome dell'edizione").fill('variant funside')
  await nuova.getByRole('button', { name: 'Aggiungi a "Da comprare"' }).click()
  await expect(page.getByRole('button', { name: 'Volume 1: Regular, Variant, da comprare' })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.alba).toMatchObject({
    ed: { '1|Variant': [1, expect.any(Number)] },
    cerca: { '1|Variant funside': [1, expect.any(Number)] },
  })
  // togliere un'edizione lascia le altre
  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await volume.getByRole('button', { name: 'Togli Regular dalla collezione' }).click()
  await expect(volume).toBeHidden()
  await expect(messaggio(page)).toContainText('Volume 1 Regular tolto')
  await page.getByRole('button', { name: 'Volume 1: Variant, da comprare' }).click()
  await volume.getByRole('button', { name: 'Togli Variant funside da quelli da comprare' }).click()
  await expect(page.getByRole('button', { name: 'Volume 1: Variant', exact: true })).toBeVisible()
})

test('regular, speciale ed entrambe si distinguono senza aprire il volume', async ({ page, github }) => {
  github.altroDispositivo((d) => {
    d.serie.bosco.ed!['2|Limited'] = [1, Date.now()]
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await apriSerie(page, 'bosco')
  const sfondo = (nome: string) =>
    page.getByRole('button', { name: nome, exact: true }).evaluate((e) => {
      const { backgroundColor, backgroundImage } = getComputedStyle(e)
      return backgroundColor + backgroundImage
    })
  await expect(page.getByRole('button', { name: 'Volume 2: Regular, Limited' })).toBeVisible()
  const sfondi = [
    await sfondo('Volume 1: Regular'),
    await sfondo('Volume 2: Regular, Limited'),
    await sfondo('Volume 3: Variant Natale'),
  ]
  expect(new Set(sfondi).size).toBe(3)
  const elenco = page.getByRole('region', { name: 'Edizioni speciali' })
  await expect(elenco.locator('dl > div')).toHaveText(['2Regular, Limited', '3Variant Natale'])
})

test('un tocco segna un volume, e si può annullare', async ({ page, github }) => {
  await apriSerie(page, 'drago')
  await page.getByRole('button', { name: 'Volume 3: manca, da comprare' }).click()
  await expect(page.getByText('Hai 3 volumi, fino al 5.')).toBeVisible()
  await sincronizzata(page)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText('Hai 2 volumi, fino al 5.')).toBeVisible()
  await expect.poll(() => github.dati!.serie.drago.vol[3]?.[0], { timeout: 10_000 }).toBe(0)
})

test('un volume si toglie dalla sua finestra, e si può annullare', async ({ page }) => {
  await apriSerie(page, 'bosco')
  await page.getByRole('button', { name: 'Volume 3: Variant Natale' }).click()
  await page.getByRole('button', { name: 'Togli Variant Natale dalla collezione' }).click()
  await expect(messaggio(page)).toContainText('Volume 3 tolto. La serie non è più completa')
  // era l'ultimo: la serie non è più completa e il 3 si può aggiungere di nuovo
  await expect(page.getByText('Hai 2 volumi.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aggiungi il volume 3' })).toBeVisible()
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: Variant Natale' })).toBeVisible()
  await expect(page.getByText('Hai tutti e 3 i volumi.')).toBeVisible()
})

test('volumi nuovi, anche saltandone', async ({ page }) => {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Aggiungi il volume 5' }).click()
  await expect(page.getByText('Hai 5 volumi.')).toBeVisible()
  await page.getByRole('button', { name: 'Aggiungi il volume 6' }).click()
  await aggiungiVolume(page, 'alba', '15')
  await expect(page.getByText('Hai 7 volumi, fino al 15.')).toBeVisible()
  await vista(page, 'Riepilogo')
  const ultimi = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Ultimi volumi aggiunti' }) })
  await expect(ultimi).toContainText("Alba d'acciaio 5-6, 15")
})

test('aggiungere un volume scegliendo edizione e destinazione', async ({ page, github }) => {
  await apriSerie(page, 'drago')
  const f = page.getByRole('dialog', { name: 'Aggiungi un volume' })
  const apriFinestra = async () => {
    await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
    await expect(f).toBeVisible()
  }
  await apriFinestra()
  await expect(f.getByLabel('Numero del volume')).toHaveValue('6')
  await f.getByRole('radiogroup', { name: 'Dove lo aggiungi?' }).getByText('Da comprare').click()
  await f.getByText('Altra', { exact: true }).click()
  const metti = f.getByRole('button', { name: 'Aggiungi a "Da comprare"' })
  await expect(metti).toBeDisabled()
  await f.getByLabel("Nome dell'edizione").fill('variant natale')
  await metti.click()
  await expect(f).toBeHidden()
  await expect(messaggio(page)).toContainText('Volume 6 Variant natale aggiunto a "Da comprare"')
  await expect(page.getByRole('button', { name: 'Volume 6: manca, da comprare' })).toBeVisible()
  // ciò che si ha già non si aggiunge di nuovo
  await apriFinestra()
  await f.getByLabel('Numero del volume').fill('5')
  await expect(f).toContainText('Hai già questo volume.')
  await expect(f.getByRole('button', { name: 'Aggiungi alla collezione' })).toBeDisabled()
  await f.getByText('Limited', { exact: true }).click()
  await f.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(page.getByRole('button', { name: 'Volume 5: Regular, Limited' })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.drago).toMatchObject({
    ed: { '5|Limited': [1, expect.any(Number)] },
    cerca: { '6|Variant natale': [1, expect.any(Number)] },
  })
})

test('da comprare: il volume resta al suo posto e un doppio tocco vale uno', async ({ page }) => {
  await vista(page, 'Da comprare')
  const drago = page.getByRole('listitem').filter({ hasText: 'Drago' })
  const daPrendere = page.getByRole('button', { name: /^Segna come comprato/ })
  const preso = drago.getByRole('button', { name: 'Comprato, tocca per annullare: volume 2 Regular' })
  await expect(daPrendere).toHaveCount(4)
  const accanto = drago.getByRole('button', { name: /volume 3/ })
  const posto = await accanto.boundingBox()
  await drago.getByRole('button', { name: 'Segna come comprato: volume 2 Regular' }).dblclick()
  await expect(preso).toBeVisible()
  expect(await accanto.boundingBox()).toEqual(posto)
  await expect(daPrendere).toHaveCount(3)
  await expect(messaggio(page)).toContainText('Comprato: Drago di carta 2')
  // si annulla ritoccandolo o dal messaggio
  await page.waitForTimeout(600)
  await preso.click()
  await expect(daPrendere).toHaveCount(4)
  await drago.getByRole('button', { name: /volume 3/ }).click()
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(daPrendere).toHaveCount(4)
  // lasciando la pagina quelli comprati spariscono
  await drago.getByRole('button', { name: /volume 4/ }).click()
  await vista(page, 'Collezione')
  await vista(page, 'Da comprare')
  await expect(drago.getByRole('button')).toHaveCount(2)
})

test('"Indietro" chiude la finestra senza lasciare la pagina', async ({ page }) => {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Volume 1: Regular' }).click()
  const volume = page.getByRole('dialog', { name: 'Volume 1' })
  await expect(volume).toBeVisible()
  await page.goBack()
  await expect(volume).toBeHidden()
  await expect(page.getByRole('heading', { name: "Alba d'acciaio" })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Collezione' })).toBeVisible()
})

test('uscendo da un modulo cambiato si chiede conferma', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  const domanda = page.getByRole('dialog', { name: 'Modifiche non salvate' })
  const editore = page.getByLabel('Editore')
  await editore.fill('Editore Tre')
  for (const esci of [() => page.goBack(), () => page.keyboard.press('Escape')]) {
    await esci()
    await expect(domanda).toBeVisible()
    // Esc chiude solo la domanda
    await page.keyboard.press('Escape')
    await expect(domanda).toBeHidden()
    await expect(editore).toHaveValue('Editore Tre')
  }
  await f.getByRole('button', { name: 'Chiudi' }).click()
  await domanda.getByRole('button', { name: 'Esci senza salvare' }).click()
  await expect(f).toBeHidden()
  await expect(page.getByText('Manga · Editore Uno')).toBeVisible()
})

test('completare una serie la mette nel filtro e i saltati da comprare', async ({ page, github }) => {
  await apriSerie(page, 'drago')
  await page.getByRole('switch', { name: 'Sto completando questa serie' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: manca', exact: true })).toBeVisible()
  await vista(page, 'Da comprare')
  await expect(page.getByRole('button', { name: /Segna come comprato/ })).toHaveCount(1)
  await sincronizzata(page)
  expect(github.dati!.serie.drago.segui).toBe(false)
  await vista(page, 'Collezione')
  await page.getByText('Da finire', { exact: true }).click()
  await expect(page.getByText('Non stai completando nessuna serie.')).toBeVisible()
  await page.getByRole('button', { name: 'Togli ricerca e filtri' }).click()
  await expect(schede(page)).toHaveCount(5)
})

test('segnare completa chiede conferma se ci sono volumi saltati', async ({ page, github }) => {
  const completa = page.getByRole('switch', { name: 'Serie completa' })
  const segui = page.getByRole('switch', { name: 'Sto completando questa serie' })
  const f = page.getByRole('dialog', { name: 'Ci sono volumi saltati' })
  await apriSerie(page, 'drago')
  await completa.click()
  await expect(f).toBeVisible()
  await expect(f).toContainText('Mancano i volumi 2-4.')
  await f.getByRole('button', { name: 'Annulla' }).click()
  await expect(f).toBeHidden()
  await expect(completa).not.toBeChecked()
  await completa.click()
  await f.getByRole('button', { name: 'Segna come completa' }).click()
  await expect(f).toBeHidden()
  await expect(completa).toBeChecked()
  await expect(segui).toBeHidden()
  await sincronizzata(page)
  expect(github.dati!.serie.drago.conclusa).toBe(true)
  await expect(page.getByText('Hai 2 volumi, fino al 5.')).toBeVisible()
  // togliere la spunta, o segnare una serie senza buchi, non chiede nulla
  await completa.click()
  await expect(segui).toBeChecked()
  await apriSerie(page, 'cometa')
  await completa.click()
  await expect(page.getByText('Hai il volume unico.')).toBeVisible()
  await expect(f).toBeHidden()
})

test('serie nuova, controlli ed eliminazione', async ({ page, github }) => {
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  let f = page.getByRole('dialog', { name: 'Aggiungi serie' })
  const titolo = f.getByLabel('Titolo', { exact: true })
  const aggiungi = f.getByRole('button', { name: 'Aggiungi', exact: true })
  await aggiungi.click()
  await expect(f).toContainText('Scrivi il titolo.')
  await titolo.fill('BOSCO')
  await aggiungi.click()
  await expect(f).toContainText('Questa serie è già nella collezione.')
  await titolo.fill('Zefiro')
  await f.getByText('Novel', { exact: true }).click()
  await aggiungi.click()
  await expect(f).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Zefiro' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Serie completa' })).toBeDisabled()
  await expect(page.getByText('Novel', { exact: true })).toBeVisible()

  f = await modificaSerie(page, 'zefiro')
  await f.getByRole('button', { name: 'Elimina serie' }).click()
  await cerca(page, '')
  await expect(schede(page)).toHaveCount(5)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(schede(page)).toHaveCount(6)
  await sincronizzata(page)
  const { alba, bosco, eco, ...altre } = github.dati!.serie
  expect({ alba, bosco, eco }).toEqual((({ alba, bosco, eco }) => ({ alba, bosco, eco }))(collezione().serie))
  expect(Object.values(altre).map((s) => s.titolo)).toContain('Zefiro (novel)')
})

test('salvare senza cambiare nulla non tocca i dati', async ({ page, github }) => {
  const f = await modificaSerie(page, 'cometa')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  await expect(page.locator('#stato')).toHaveText('Sincronizzato')
  expect(github.scritture).toBe(0)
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
  await expect(page.locator('main dl > div')).toHaveText([
    'serie5',
    'volumi diversi11',
    'copie in tutto13',
    'edizioni speciali3',
    'serie complete1',
    'volumi da comprare4',
  ])
  await expect(sezione('Copie per edizione').getByRole('listitem')).toHaveText(['Regular10', 'Variant2', 'Limited1'])
  await expect(sezione('Serie per editore').getByRole('listitem')).toHaveText(['Editore Due2', 'Editore Uno1'])
  // le importazioni non contano come aggiunte
  await expect(sezione('Ultimi volumi aggiunti')).toHaveCount(0)
})

test('un volume da comprare in edizione speciale si segna in quella edizione', async ({ page, github }) => {
  github.altroDispositivo((d) => {
    const t = Date.now()
    d.serie.drago.cerca = { '3|Variant': [1, t], '4|Variant': [1, t], '4|Box': [1, t] }
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await apriSerie(page, 'drago variant')
  await page.getByRole('button', { name: 'Volume 3: manca, da comprare' }).click()
  await page.getByRole('button', { name: 'Segna come comprato: Variant' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: Variant', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Volume 4: manca, da comprare' }).click()
  await page.getByRole('button', { name: 'Togli Box da quelli da comprare' }).click()
  await expect(page.getByRole('button', { name: 'Volume 4: manca, da comprare' })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.drago.vol).not.toHaveProperty('3')
})

test("un volume da comprare oltre l'ultimo si vede nella griglia", async ({ page }) => {
  await apriSerie(page, 'eco')
  await expect(page.getByRole('button', { name: 'Volume 2: manca, da comprare' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aggiungi il volume 3' })).toBeVisible()
})

test('un clic fuori non chiude la finestra e non perde ciò che si è scritto', async ({ page }) => {
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi serie' })
  await f.getByLabel('Titolo', { exact: true }).fill('Zefiro')
  await page.mouse.click(4, 300)
  await page.waitForTimeout(400) // il tempo della chiusura
  await expect(f).toBeVisible()
  await expect(f.getByLabel('Titolo', { exact: true })).toHaveValue('Zefiro')
})

test('manga e novel con lo stesso nome si distinguono', async ({ page, github }) => {
  github.altroDispositivo((d) => {
    d.serie.cometa2 = { ...d.serie.cometa, titolo: 'Cometa', cerca: { '2|Regular': [1, 1] } }
    d.serie.cometa.cerca = { '2|Regular': [1, 1] }
  })
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(schede(page)).toHaveCount(6)
  await vista(page, 'Da comprare')
  const acquisti = page.getByRole('list', { name: 'Da comprare' })
  await expect(acquisti.getByRole('link', { name: 'Cometa', exact: true })).toBeVisible()
  await expect(acquisti.getByRole('link', { name: 'Cometa (novel)' })).toBeVisible()
  await vista(page, 'Riepilogo')
  const top = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Serie con più volumi' }) })
  await expect(top).toContainText('Cometa (novel)')
})
