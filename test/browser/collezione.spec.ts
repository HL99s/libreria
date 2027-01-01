import {
  elimina,
  aggiungiVolume,
  apri,
  apriSerie,
  cerca,
  collezione,
  collezioneAperta,
  expect,
  messaggio,
  modificaSerie,
  schede,
  sincronizzata,
  tempiVeri,
  test,
  vista,
} from './base'
import type { Locator } from '@playwright/test'
import { misura } from './misure'

test.beforeEach(({ page }) => apri(page))

test("filtri, che restano passando a un'altra pagina", async ({ page }) => {
  const quante = page.locator('#quante')
  await expect(quante).toHaveText('4 serie · 12 volumi')
  await page.getByText('Complete', { exact: true }).click()
  await expect(schede(page)).toHaveText([/Completa · 3.*Bosco/])
  await vista(page, 'Da comprare')
  await vista(page, 'Collezione')
  await expect(schede(page)).toHaveCount(1)
  await page.getByText('Da finire', { exact: true }).click()
  await expect(schede(page)).toHaveText([/2 volumi.*Drago/])
  await expect(quante).toHaveText('1 serie · 2 volumi') // segue i filtri
  await page.getByText('Tutte', { exact: true }).click()

  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByLabel('Solo con edizioni speciali').check()
  await expect(schede(page)).toHaveCount(2)
  // Eco ha un numero solo ma in tre edizioni: sulla copertina c'è scritto "3 volumi"
  await page.getByLabel('Solo con un volume').check()
  await expect(schede(page)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Filtri (2)' })).toBeVisible()
  await cerca(page, 'niente')
  await expect(page.getByText('Nessuna serie trovata.')).toBeVisible()
  await page.getByRole('button', { name: 'Togli ricerca e filtri' }).click()
  await expect(quante).toHaveText('4 serie · 12 volumi')
})

test('ricerca, che resta tornando indietro', async ({ page }) => {
  await cerca(page, 'paper dragon')
  await expect(schede(page)).toHaveText([/Drago di carta/])
  await cerca(page, 'editore due')
  await expect(schede(page)).toHaveCount(1)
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

test('ordine, ricordato alla riapertura', async ({ page, github }) => {
  await github.arriva(page, (d) => (d.serie.drago = { ...d.serie.drago, aggiunta: '2026-01-01', t: Date.now() }))
  await expect(schede(page).first()).toContainText('Alba')
  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByLabel('Ordina').selectOption('Per data di aggiunta')
  await expect(schede(page).first()).toContainText('Drago')
  await page.reload()
  await expect(schede(page).first()).toContainText('Drago')
})

test('sulla copertina contano ogni edizione e gli extra, tranne il box', async ({ page, github }) => {
  await cerca(page, 'eco')
  await expect(schede(page)).toHaveText([/3 volumi.*Eco/])
  await github.arriva(page, (d) => {
    d.serie.eco.ed!['|Fanbook'] = [1, Date.now()]
  })
  await expect(schede(page)).toHaveText([/4 volumi.*Eco/])
  // dentro si legge lo stesso numero, con la spiegazione
  const volumi = page.getByRole('region', { name: 'Hai 4 volumi (di cui 2 edizioni speciali e 1 extra)', exact: true })
  await schede(page).getByRole('link').click()
  await expect(volumi).toContainText('Volume 1')
  // nella pagina della serie gli extra stanno con le edizioni speciali, dopo i volumi e prima dello stato
  const extra = page.getByRole('region', { name: 'Extra', exact: true })
  await expect(extra.getByRole('listitem')).toHaveText(['Box', 'Fanbook'])
  // più edizioni dello stesso volume sono voci separate
  const speciali = page.getByRole('region', { name: 'Edizioni speciali', exact: true }).getByRole('listitem')
  await expect(speciali).toHaveText(['Limited', 'Variant'])
  const y = async (l: typeof extra) => (await l.boundingBox())!.y
  expect(await y(extra)).toBeGreaterThanOrEqual(
    await y(page.getByRole('region', { name: 'Edizioni speciali', exact: true })),
  )
  expect(await y(extra)).toBeLessThan(await y(page.getByRole('region', { name: 'Stato della serie' })))
  // il pulsante sta con la griglia a cui si riferisce
  await expect(volumi.getByRole('button', { name: 'Aggiungi un volume' })).toBeVisible()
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
  await github.arriva(page, (d) => {
    d.serie.bosco.ed!['2|Limited'] = [1, Date.now()]
  })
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
  const elenco = page.getByRole('region', { name: 'Edizioni speciali', exact: true })
  // la regular non è un'edizione speciale: lì non si ripete
  await expect(elenco.locator('dl > div')).toHaveText(['2Limited', '3Variant Natale'])
})

test('un tocco segna un volume, e si può annullare', async ({ page, github }) => {
  await apriSerie(page, 'drago')
  // un volume saltato si apre come quelli scelti a mano: sembrano uguali, e reagiscono allo stesso modo
  await page.getByRole('button', { name: 'Volume 3: manca, da comprare' }).click()
  const volume = page.getByRole('dialog', { name: 'Volume 3' })
  await expect(volume).toContainText('È qui perché stai completando la serie.')
  await expect(volume.getByRole('button', { name: /^Togli/ })).toHaveCount(0)
  await volume.getByRole('button', { name: 'Segna come comprato: Regular' }).click()
  await expect(page.getByText("Dall'1 al 5 (mancano 2 e 4)")).toBeVisible()
  await sincronizzata(page)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText("Dall'1 al 5 (mancano 2-4)")).toBeVisible()
  await expect.poll(() => github.dati!.serie.drago.vol[3]?.[0], { timeout: 10_000 }).toBe(0)
})

test('un volume si toglie dalla sua finestra, e si può annullare', async ({ page }) => {
  await apriSerie(page, 'bosco')
  await page.getByRole('button', { name: 'Volume 3: Variant Natale' }).click()
  await page.getByRole('button', { name: 'Togli Variant Natale dalla collezione' }).click()
  await expect(messaggio(page)).toContainText('Volume 3 tolto. La serie non è più completa.')
  // era l'ultimo: la serie non è più completa e il 3 si può aggiungere di nuovo
  await expect(page.getByText('Hai 2 volumi')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aggiungi il volume 3' })).toBeVisible()
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: 'Volume 3: Variant Natale' })).toBeVisible()
  await expect(page.getByText('Hai tutti e 3 i volumi')).toBeVisible()
})

test('un volume rimesso con "Annulla" tiene la data in cui era entrato', async ({ page, github }) => {
  await apriSerie(page, 'alba')
  const secondo = page.getByRole('button', { name: 'Volume 2: Regular' })
  const f = page.getByRole('dialog', { name: 'Volume 2' })
  await secondo.click()
  await expect(f).toContainText('Dal 14 novembre 2023')
  await f.getByRole('button', { name: 'Togli Regular dalla collezione' }).click()
  await expect(page.getByRole('button', { name: 'Volume 2: manca' })).toBeVisible()
  // la data resta anche se il volume tolto è già arrivato su GitHub
  await sincronizzata(page)
  expect(github.dati!.serie.alba.vol[2][0]).toBe(0)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(secondo).toBeVisible()
  await expect.poll(() => github.dati!.serie.alba.vol[2][0], { timeout: 10_000 }).toBe(1)
  await page.reload()
  await secondo.click()
  await expect(f).toContainText('Dal 14 novembre 2023')
  await page.keyboard.press('Escape')
  await vista(page, 'Cronologia')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Collezione iniziale'])
})

test('volumi nuovi, anche saltandone', async ({ page }) => {
  await apriSerie(page, 'alba')
  await page.getByRole('button', { name: 'Aggiungi il volume 5' }).click()
  await expect(page.getByText('Hai 5 volumi')).toBeVisible()
  await page.getByRole('button', { name: 'Aggiungi il volume 6' }).click()
  await aggiungiVolume(page, 'alba', '15')
  await expect(page.getByText("Dall'1 al 15 (mancano 7-14)")).toBeVisible()
  await vista(page, 'Cronologia')
  await expect(page.getByRole('main').getByRole('link', { name: /Alba/ })).toContainText('Volumi 5-6, 15')
})

test('aggiungere un volume scegliendo edizione e destinazione', async ({ page, github }) => {
  await apriSerie(page, 'drago')
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  const apriFinestra = async () => {
    await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
    await expect(f).toBeVisible()
  }
  await apriFinestra()
  await expect(f.getByLabel('Dal volume')).toHaveValue('6')
  // il box non c'è: è un extra, non un'edizione di un volume
  await expect(f.getByRole('radiogroup', { name: 'Edizione' }).getByRole('radio')).toHaveCount(5)
  await expect(f.getByRole('radio', { name: 'Box' })).toHaveCount(0)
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
  await f.getByLabel('Dal volume').fill('5')
  await expect(f).toContainText('Hai già questo volume')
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

test('un volume mezzo si aggiunge, sta tra gli interi e si sincronizza', async ({ page, github }) => {
  await apriSerie(page, 'alba') // ha i volumi da 1 a 4
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  const apri = () => page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const scrivi = async (campo: string, testo: string) => {
    await f.getByLabel(campo, { exact: true }).fill('')
    await f.getByLabel(campo, { exact: true }).pressSequentially(testo)
  }
  await apri()
  // con la virgola, come sulla tastiera italiana dell'iPhone
  await scrivi('Dal volume', '4,5')
  await expect(f.getByLabel('Dal volume')).toHaveValue('4.5')
  await expect(f.getByLabel('Al volume', { exact: true })).toHaveValue('4.5')
  await f.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(f).toBeHidden()
  await expect(messaggio(page)).toContainText('Volume 4.5 aggiunto')
  await expect(page.getByRole('heading', { name: 'Hai 5 volumi' })).toBeVisible()
  const griglia = page.getByRole('list', { name: 'Volumi' }).getByRole('listitem')
  await expect(griglia).toHaveText(['1', '2', '3', '4', '4.5', '5'])
  await expect(page.getByRole('button', { name: 'Aggiungi il volume 5' })).toBeVisible()
  // da comprare, tra due interi che si hanno
  await apri()
  await expect(f.getByLabel('Dal volume')).toHaveValue('5')
  await scrivi('Dal volume', '2.5')
  await f.getByText('Da comprare', { exact: true }).click()
  await f.getByRole('button', { name: 'Aggiungi a "Da comprare"' }).click()
  await expect(f).toBeHidden()
  await expect(griglia).toHaveText(['1', '2', '2.5', '3', '4', '4.5', '5'])
  await expect(page.getByRole('button', { name: 'Volume 2.5: manca, da comprare' })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.alba).toMatchObject({
    vol: { '4.5': [1, expect.any(Number)] },
    cerca: { '2.5|Regular': [1, expect.any(Number)] },
  })
  // togliendolo sparisce: un mezzo non risulta mancante
  await page.getByRole('button', { name: 'Volume 4.5: Regular' }).click()
  await page
    .getByRole('dialog', { name: 'Volume 4.5' })
    .getByRole('button', { name: /^Togli/ })
    .first()
    .click()
  await expect(griglia).toHaveText(['1', '2', '2.5', '3', '4', '5'])
})

test("un'edizione scritta con altre maiuscole non si aggiunge due volte", async ({ page }) => {
  await apriSerie(page, 'bosco')
  await page.getByRole('button', { name: 'Volume 3: Variant Natale' }).click()
  await page.getByRole('button', { name: "Aggiungi un'altra edizione" }).click()
  const f = page.getByRole('dialog', { name: "Volume 3: aggiungi un'edizione" })
  await f.getByText('Altra', { exact: true }).click()
  await f.getByLabel("Nome dell'edizione").fill('variant natale')
  await expect(f).toContainText('Hai già questa edizione.')
  await expect(f.getByRole('button', { name: 'Aggiungi alla collezione' })).toBeDisabled()
})

test('un doppio tocco segna un volume senza aprirlo', async ({ page }) => {
  await tempiVeri(page)
  await apriSerie(page, 'alba')
  const box = (await page.getByRole('button', { name: 'Aggiungi il volume 5' }).boundingBox())!
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 60 })
  const quinto = page.getByRole('button', { name: 'Volume 5: Regular' })
  await expect(quinto).toBeVisible()
  await page.waitForTimeout(600)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // passato mezzo secondo si apre
  await quinto.click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('extra: si aggiungono, si rinominano e si tolgono', async ({ page, github }) => {
  await apriSerie(page, 'alba')
  const extra = page.getByRole('region', { name: 'Extra', exact: true }).getByRole('listitem')
  const nuovo = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await expect(extra).toHaveCount(0)
  const apriNuovo = async () => {
    await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
    await expect(nuovo).toBeVisible()
    await nuovo.getByRole('radiogroup', { name: 'Cosa aggiungi?' }).getByText('Extra').click()
  }
  await apriNuovo()
  // uno alla volta: una virgola fa parte del nome
  await nuovo.getByLabel("Nome dell'extra").fill('fanbok, il sole')
  await nuovo.getByRole('button', { name: 'Aggiungi agli extra' }).click()
  await expect(nuovo).toBeHidden()
  await expect(extra).toHaveText(['Fanbok, il sole'])
  await expect(page.getByRole('heading', { name: 'Hai 5 volumi' })).toBeVisible()
  await apriNuovo()
  await nuovo.getByLabel("Nome dell'extra").fill('artbook')
  await nuovo.getByRole('button', { name: 'Aggiungi agli extra' }).click()
  await expect(nuovo).toBeHidden()
  await expect(extra).toHaveText(['Artbook', 'Fanbok, il sole'])
  await expect(page.getByRole('heading', { name: 'Hai 6 volumi' })).toBeVisible()
  await apriNuovo()
  await nuovo.getByLabel("Nome dell'extra").fill('ARTBOOK')
  await expect(nuovo).toContainText('Hai già questo extra.')
  await expect(nuovo.getByRole('button', { name: 'Aggiungi agli extra' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(nuovo).toBeHidden()

  const scheda = page.getByRole('dialog', { name: "Modifica l'extra" })
  await extra.getByRole('button', { name: /^Fanbok/ }).click()
  await expect(scheda).toBeVisible()
  await scheda.getByLabel("Nome dell'extra").fill('Fanbook, il sole')
  await scheda.getByRole('button', { name: 'Salva' }).click()
  await expect(scheda).toBeHidden()
  await expect(extra).toHaveText(['Artbook', 'Fanbook, il sole'])
  await extra.getByRole('button', { name: /^Artbook/ }).click()
  await scheda.getByRole('button', { name: 'Togli dalla collezione' }).click()
  await expect(extra).toHaveText(['Fanbook, il sole'])
  await sincronizzata(page)
  expect(github.dati!.serie.alba.ed).toMatchObject({
    '|Fanbook, il sole': [1, expect.any(Number), expect.any(Number)],
    '|Artbook': [0, expect.any(Number)],
  })
})

test("un'edizione speciale si rinomina, e si può annullare", async ({ page }) => {
  await apriSerie(page, 'eco')
  const speciali = page.getByRole('region', { name: 'Edizioni speciali', exact: true }).getByRole('listitem')
  const scheda = page.getByRole('dialog', { name: "Volume 1: modifica l'edizione" })
  await page.getByRole('button', { name: /^Volume 1:/ }).click()
  await expect(page.getByRole('button', { name: 'Cambia nome a Regular' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Cambia nome a Variant' }).click()
  await expect(scheda).toBeVisible()
  const nome = scheda.getByLabel("Nome dell'edizione")
  await expect(nome).toHaveValue('Variant')
  const salva = scheda.getByRole('button', { name: 'Salva' })
  await nome.fill('limited')
  await expect(scheda).toContainText('Hai già questa edizione.')
  await expect(salva).toBeDisabled()
  await nome.fill('Variant, Natale')
  await salva.click()
  await expect(scheda).toBeHidden()
  await expect(speciali).toHaveText(['Limited', 'Variant, Natale'])
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(speciali).toHaveText(['Limited', 'Variant'])
  // anche dall'elenco nella pagina, come gli extra
  await speciali.getByRole('button', { name: 'Limited, volume 1: cambia nome' }).click()
  await expect(nome).toHaveValue('Limited')
  await nome.fill('Limited Edition')
  await salva.click()
  await expect(speciali).toHaveText(['Limited Edition', 'Variant'])
})

test("il nome di un'edizione scritto a mano può contenere una virgola", async ({ page }) => {
  await apriSerie(page, 'eco')
  await page.getByRole('button', { name: 'Aggiungi un volume o un extra' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await f.getByLabel('Dal volume').fill('1')
  await f.getByText('Altra', { exact: true }).click()
  await f.getByLabel("Nome dell'edizione").fill('sole, luna')
  await f.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(f).toBeHidden()
  await expect(messaggio(page)).toContainText('Volume 1 Sole, luna aggiunto')
  const speciali = page.getByRole('region', { name: 'Edizioni speciali', exact: true }).getByRole('listitem')
  await expect(speciali).toHaveText(['Limited', 'Sole, luna', 'Variant'])
})

test('da comprare: il volume resta al suo posto e un doppio tocco vale uno', async ({ page }) => {
  await tempiVeri(page)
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

test('da comprare: segnandone uno più avanti non compaiono i saltati sotto il dito', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    d.serie.drago.cerca = { '9|Regular': [1, Date.now()], '9|Limited': [1, Date.now()] }
    d.serie.drago.editore = 'Editore Tre'
    d.serie.drago.t = Date.now()
  })
  await vista(page, 'Da comprare')
  const drago = page.getByRole('listitem').filter({ hasText: 'Drago' })
  await expect(drago).toContainText('Editore Tre')
  // la regular viene prima delle altre edizioni
  await expect(drago.getByRole('button')).toHaveText(['2', '3', '4', '9', '9 Limited'])
  const nono = drago.getByRole('button', { name: 'volume 9 Regular' })
  const posto = await nono.boundingBox()
  await nono.click()
  await expect(nono).toHaveAccessibleName(/^Comprato/)
  await expect(drago.getByRole('button')).toHaveCount(5)
  expect(await nono.boundingBox()).toEqual(posto)
  // aprendo la scheda e tornando indietro la spunta c'è ancora
  await drago.getByRole('link', { name: 'Drago di carta' }).click()
  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(nono).toHaveAccessibleName(/^Comprato/)
  await nono.click()
  await expect(nono).toHaveAccessibleName(/^Segna/)
  await page.waitForTimeout(600) // altrimenti varrebbe come un doppio tocco
  await nono.click()
  // da un'altra sezione l'elenco si aggiorna
  await vista(page, 'Collezione')
  await vista(page, 'Da comprare')
  await expect(drago.getByRole('button')).toHaveText(['2', '3', '4', '6', '7', '8', '9 Limited'])
})

test('più volumi in una volta, con un solo "Annulla"', async ({ page }) => {
  await apriSerie(page, 'alba')
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  // toccando la casella si sostituisce il numero proposto
  const dal = f.getByLabel('Dal volume')
  const selezionato = (l: typeof dal) =>
    expect.poll(() => l.evaluate((e: HTMLInputElement) => e.value.slice(e.selectionStart!, e.selectionEnd!)))
  await dal.click()
  await selezionato(dal).toBe('5')
  await page.keyboard.type('3')
  await expect(dal).toHaveValue('3')
  await expect(f.getByLabel('Al volume', { exact: true })).toHaveValue('3')
  await f.getByLabel('Al volume', { exact: true }).click()
  await selezionato(f.getByLabel('Al volume', { exact: true })).toBe('3')
  await page.keyboard.type('2')
  await expect(f).toContainText('I numeri sono invertiti.')
  await f.getByLabel('Al volume', { exact: true }).fill('8')
  await expect(f).toContainText('Gli altri ci sono già.')
  await f.getByRole('button', { name: 'Aggiungi 4 volumi' }).click()
  await expect(messaggio(page)).toContainText('Volumi 5-8 aggiunti')
  await expect(page.getByText('Hai 8 volumi')).toBeVisible()
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByText('Hai 4 volumi')).toBeVisible()
})

test('una serie si elimina dalla sua pagina, non da "Modifica", e solo dopo averlo confermato', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  await expect(f.getByRole('button', { name: /Elimina/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(f).toBeHidden()
  const domanda = page.getByRole('dialog', { name: 'Eliminare la serie?' })
  const pulsante = page.getByRole('button', { name: 'Elimina serie' })
  await pulsante.click()
  await expect(domanda).toContainText("Elimini Alba d'acciaio e i 4 volumi che contiene.")
  await page.keyboard.press('Escape')
  await expect(domanda).toBeHidden()
  await expect(pulsante).toBeFocused()
  await elimina(page)
  await expect(messaggio(page)).toContainText('Serie eliminata')
  await cerca(page, '')
  await expect(schede(page)).toHaveCount(3)
})

test("un'edizione speciale si toglie anche dal suo elenco", async ({ page }) => {
  await apriSerie(page, 'eco')
  const speciali = page.getByRole('region', { name: 'Edizioni speciali', exact: true }).getByRole('listitem')
  await speciali.getByRole('button', { name: /^Limited/ }).click()
  await page.getByRole('button', { name: 'Togli dalla collezione' }).click()
  await expect(speciali).toHaveText(['Variant'])
  await expect(messaggio(page)).toContainText('Volume 1 Limited tolto')
})

test("una ricerca senza risultati dice se la serie è nascosta dai filtri o in un'altra collezione", async ({
  page,
}) => {
  await page.getByText('Complete', { exact: true }).click()
  await cerca(page, 'alba')
  await page.getByRole('button', { name: 'Senza filtri: 1' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('alba')
  await expect(schede(page)).toHaveCount(1)
  await cerca(page, 'cometa')
  await page.getByRole('link', { name: 'Light novel: 1' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('cometa')
  await expect(schede(page)).toHaveCount(1)
})

test("un'edizione solo da comprare non sembra posseduta", async ({ page, github }) => {
  await github.arriva(page, (d) => (d.serie.alba.cerca = { '5|Deluxe': [1, Date.now()] }))
  await cerca(page, 'deluxe')
  await expect(schede(page)).toHaveText([/Alba.*Da comprare: 5 Deluxe/])
  await expect(schede(page)).not.toContainText('Trovata per')
})

test('con un modulo cambiato il browser chiede conferma prima di ricaricare', async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  const chiede = () => page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await chiede()).toBe(false)
  await f.getByLabel('Editore').fill('Editore Tre')
  expect(await chiede()).toBe(true)
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  expect(await chiede()).toBe(false)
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
  const perde = domanda.getByRole('button', { name: 'Esci senza salvare' })
  await expect(perde).toHaveCSS('background-color', 'rgb(201, 42, 42)')
  await perde.click()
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
  await expect(schede(page)).toHaveCount(4)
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
  await expect(segui).toBeDisabled()
  await expect(segui).not.toBeChecked()
  await sincronizzata(page)
  expect(github.dati!.serie.drago.conclusa).toBe(true)
  await expect(page.getByText("Dall'1 al 5 (mancano 2-4)")).toBeVisible()
  // togliere la spunta, o segnare una serie senza buchi, non chiede nulla
  await completa.click()
  await expect(segui).toBeChecked()
  await apriSerie(page, 'cometa', 'Light novel')
  await completa.click()
  await expect(page.getByText('Hai il volume unico')).toBeVisible()
  await expect(f).toBeHidden()
})

test('le frasi si accordano con quanti volumi ed extra ci sono', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    const segna = (...n: number[]) => Object.fromEntries(n.map((x) => [x, [1, Date.now()] as [1, number]]))
    Object.assign(d.serie.alba, { vol: segna(1, 2, 3, 4, 5, 6, 7, 9), aggiunta: '2024-03-08', t: Date.now() })
  })
  await apriSerie(page, 'alba')
  await expect(page.getByText("Nella collezione dall'8 marzo 2024")).toBeVisible()
  await page.getByRole('switch', { name: 'Serie completa' }).click()
  const saltato = page.getByRole('dialog', { name: "C'è un volume saltato" })
  await expect(saltato).toContainText('Manca il volume 8.')
  await saltato.getByRole('button', { name: 'Annulla' }).click()
  await page.getByRole('button', { name: 'Elimina serie' }).click()
  await expect(page.getByText("Elimini Alba d'acciaio e gli 8 volumi che contiene.")).toBeVisible()
})

test('una serie doppia si può correggere', async ({ page, github }) => {
  await github.arriva(page, (d) => (d.serie.bosco2 = { ...d.serie.bosco, t: Date.now() }))
  await page.goto('/#/serie/bosco2')
  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog', { name: 'Modifica serie' })
  await f.getByLabel('Editore').fill('Editore Tre')
  // il titolo di un'altra serie resta vietato
  const titolo = f.getByLabel('Titolo', { exact: true })
  await titolo.fill('Eco')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f.getByText('Questa serie è già nella collezione.')).toBeVisible()
  await titolo.fill('Bosco')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  await expect.poll(() => github.dati.serie.bosco2.editore, { timeout: 10_000 }).toBe('Editore Tre')
})

test('serie nuova, controlli ed eliminazione', async ({ page, github }) => {
  await collezioneAperta(page, 'Light novel')
  await page.getByRole('button', { name: 'Aggiungi serie' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi serie' })
  const titolo = f.getByLabel('Titolo', { exact: true })
  const aggiungi = f.getByRole('button', { name: 'Aggiungi', exact: true })
  await aggiungi.click()
  await expect(f).toContainText('Scrivi il titolo.')
  await titolo.fill('COMETA')
  await aggiungi.click()
  await expect(f).toContainText('Questa serie è già nella collezione.')
  await titolo.fill('Zefiro')
  await aggiungi.click()
  await expect(f).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Zefiro' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Serie completa' })).toBeDisabled()
  await expect(page.getByText('Light novel', { exact: true })).toBeVisible()

  // anche se è vuota si chiede conferma
  await elimina(page)
  await cerca(page, '')
  await expect(schede(page)).toHaveCount(1)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(schede(page)).toHaveCount(2)
  await sincronizzata(page)
  const { alba, bosco, eco, ...altre } = github.dati!.serie
  expect({ alba, bosco, eco }).toEqual((({ alba, bosco, eco }) => ({ alba, bosco, eco }))(collezione().serie))
  expect(Object.values(altre).map((s) => s.titolo)).toContain('Zefiro (novel)')
})

test('salvare senza cambiare nulla non tocca i dati', async ({ page, github }) => {
  const f = await modificaSerie(page, 'cometa', 'Light novel')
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
  await expect(page.locator('main dl').first().locator('> div')).toHaveText([
    'Volumi in tutto13',
    'Volumi manga12',
    'Volume light novel1',
    'Funko Pop0',
    'Set LEGO0',
  ])
  const totali = page.locator('main dl').last()
  await expect(totali.locator('> div')).toHaveText([
    'Serie4',
    'Volumi diversi10',
    'Serie completa1',
    'Volumi da comprare4',
  ])
  await expect(sezione('Edizioni speciali').getByRole('listitem')).toHaveText(['Variant2', 'Limited1'])
  // a pari numero in ordine alfabetico
  await expect(sezione('Serie per editore').getByRole('listitem')).toHaveText(['Editore Due1', 'Editore Uno1'])
  // ogni voce apre ciò che ha contato
  await totali.getByRole('link', { name: 'Serie completa' }).click()
  await expect(schede(page)).toHaveText([/Bosco/])
  await page.goBack()
  await sezione('Serie per editore')
    .getByRole('link', { name: /Editore Uno/ })
    .click()
  await expect(schede(page)).toHaveText([/Alba/])
  await page.goBack()
  // la scelta tra manga e light novel si ritrova tornando indietro
  await page.getByRole('radiogroup', { name: 'Quale collezione' }).getByText('Light novel').click()
  await expect(totali.locator('> div').first()).toHaveText('Serie1')
  await sezione('Serie con più volumi').getByRole('link', { name: 'Cometa' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cometa' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('radio', { name: 'Light novel' })).toBeChecked()
})

test('cronologia dei volumi aggiunti', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    const il = (g: number) => new Date(2027, 1, g, 12).getTime()
    d.serie.alba.vol[5] = [1, il(3)]
    d.serie.alba.vol[6] = [1, il(3) + 1]
    d.serie.alba.ed = { '5|Variant': [1, il(3)], '|Fanbook': [1, il(3)] }
    d.serie.bosco.vol[4] = [1, il(9)]
    d.serie.drago.vol[2] = [1, new Date(2027, 0, 31, 12).getTime()]
  })
  await vista(page, 'Cronologia')
  await expect(page.getByRole('heading', { level: 1, name: 'Cronologia' })).toBeVisible()
  const mese = (name: string) => page.getByRole('region', { name })
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Febbraio 2027',
    'Gennaio 2027',
    'Collezione iniziale',
  ])
  await expect(mese('Febbraio 2027')).toContainText('5 volumi')
  await expect(mese('Febbraio 2027').getByRole('heading', { level: 3 })).toHaveText(['9 febbraio', '3 febbraio'])
  await expect(mese('Gennaio 2027')).toContainText('1 volume')
  await expect(mese('Collezione iniziale')).toContainText('13 volumi')
  const alba = mese('Febbraio 2027').getByRole('link', { name: /Alba/ })
  for (const testo of ['Volumi 5-6', '5 Variant', 'Fanbook']) await expect(alba).toContainText(testo)
  // da una serie si torna qui
  await alba.click()
  await expect(page.getByRole('heading', { level: 1, name: "Alba d'acciaio" })).toBeVisible()
  await page.getByRole('button', { name: 'Indietro' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cronologia' })).toBeVisible()
})

test('un volume da comprare in edizione speciale si segna in quella edizione', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    const t = Date.now()
    d.serie.drago.cerca = { '3|Variant': [1, t], '4|Variant': [1, t], '4|Box': [1, t] }
  })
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
  await github.arriva(page, (d) => {
    d.serie.cometa2 = { ...d.serie.cometa, titolo: 'Cometa', cerca: { '2|Regular': [1, 1] } }
    d.serie.cometa.cerca = { '2|Regular': [1, 1] }
    d.serie.cometa.vol = { 1: [1, 1], 3: [1, 1], 4: [1, 1] } // abbastanza per stare tra le serie con più volumi
  })
  await expect(schede(page)).toHaveCount(5)
  await vista(page, 'Da comprare')
  for (const [elenco, id] of [
    ['Manga da comprare', 'cometa2'],
    ['Light novel da comprare', 'cometa'],
  ]) {
    const link = page.getByRole('list', { name: elenco }).getByRole('link', { name: 'Cometa', exact: true })
    await expect(link).toHaveAttribute('href', '#/serie/' + id)
  }
  await vista(page, 'Riepilogo')
  const top = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Serie con più volumi' }) })
  await expect(top.getByRole('link', { name: /Cometa/ })).toHaveAttribute('href', '#/serie/cometa2')
  await page.getByRole('radiogroup', { name: 'Quale collezione' }).getByText('Light novel').click()
  await expect(top.getByRole('link', { name: /Cometa/ })).toHaveAttribute('href', '#/serie/cometa')
  await github.arriva(page, (d) => {
    d.serie.cometa.vol[5] = [1, Date.UTC(2027, 1, 10, 12)]
    d.serie.cometa2.vol[5] = [1, Date.UTC(2027, 1, 10, 13)] // nello stesso istante sembrerebbero importate
  })
  await vista(page, 'Cronologia')
  for (const [name, id] of [
    ['Cometa Volume 5', 'cometa2'],
    ['Cometa Light novel · Volume 5', 'cometa'],
  ])
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', '#/serie/' + id)
})

test('una serie resta nella sua collezione, anche scrivendo "(novel)" nel titolo', async ({ page, github }) => {
  const f = await modificaSerie(page, 'alba')
  await expect(f.getByRole('radiogroup')).toHaveCount(0)
  await f.getByLabel('Titolo', { exact: true }).fill('Aurora (novel)')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByRole('heading', { name: 'Aurora', exact: true })).toBeVisible()
  await expect(page.getByText(/^Manga/)).toBeVisible()
  await sincronizzata(page)
  expect(JSON.parse(github.file['dati/manga.json'].testo).serie.alba.titolo).toBe('Aurora')
  expect(Object.keys(JSON.parse(github.file['dati/novel.json'].testo).serie)).toEqual(['cometa'])
})

test('genere e target: si scelgono, si filtrano e si contano', async ({ page, github }) => {
  // senza serie che li hanno i filtri non compaiono
  await page.getByRole('button', { name: 'Filtri' }).click()
  await expect(page.getByLabel('Ordina')).toBeVisible()
  await expect(page.getByLabel('Genere')).toHaveCount(0)
  await page.keyboard.press('Escape')

  let f = await modificaSerie(page, 'alba')
  const genere = (nome: string) => f.getByRole('group', { name: 'Generi' }).getByText(nome, { exact: true })
  await f.getByLabel('Target').selectOption('Seinen')
  for (const g of ['Sport', 'Azione', 'Fantasy', 'Commedia', 'Isekai']) await genere(g).click()
  await expect(f.getByRole('checkbox', { name: 'Horror' })).toBeDisabled() // al massimo cinque
  for (const g of ['Fantasy', 'Commedia', 'Isekai']) await genere(g).click()
  await expect(f.getByRole('checkbox', { name: 'Horror' })).toBeEnabled()
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f).toBeHidden()
  await expect(page.getByText('Manga · Seinen · Editore Uno')).toBeVisible()
  await expect(page.getByText('Azione, Sport', { exact: true })).toBeVisible()
  await sincronizzata(page)
  expect(github.dati!.serie.alba).toMatchObject({ target: 'Seinen', generi: ['Azione', 'Sport'] })

  // rimettere tutto com'era non è una modifica
  f = await modificaSerie(page, 'alba')
  await genere('Sport').click()
  await genere('Sport').click()
  await page.keyboard.press('Escape')
  await expect(f).toBeHidden()

  await vista(page, 'Collezione')
  await cerca(page, '')
  await page.getByRole('button', { name: 'Filtri' }).click()
  await expect(page.getByLabel('Genere').locator('option')).toHaveText(['Tutti', 'Azione', 'Sport'])
  await page.getByLabel('Genere').selectOption('Sport')
  await page.getByLabel('Target').selectOption('Seinen')
  await expect(schede(page)).toHaveText([/Alba/])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Filtri (2)' })).toBeVisible()

  await vista(page, 'Riepilogo')
  const sezione = (t: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: t }) })
  await expect(sezione('Serie per genere').getByRole('listitem')).toHaveText(['Azione1', 'Sport1'])
  await expect(sezione('Serie per target').getByRole('listitem')).toHaveText(['Seinen1'])
})

test('i filtri si chiudono con un tocco fuori o con "Indietro", senza lasciare la pagina', async ({ page }) => {
  await collezioneAperta(page, 'Light novel')
  await collezioneAperta(page, 'Manga')
  const ordina = page.getByLabel('Ordina')
  await page.getByRole('button', { name: 'Filtri' }).click()
  await expect(ordina).toBeVisible()
  const serie = (await schede(page).getByRole('link').first().boundingBox())!
  await page.mouse.click(serie.x + 20, serie.y + serie.height / 2)
  await expect(ordina).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Collezione' })).toBeVisible()
  await page.getByRole('button', { name: 'Filtri' }).click()
  await expect(ordina).toBeVisible()
  await page.goBack()
  await expect(ordina).toBeHidden()
  await expect(page.getByRole('radio', { name: 'Manga', exact: true })).toBeChecked()
})

test('filtri attivi e ordine si leggono sotto la ricerca, che si svuota con un tocco', async ({ page }) => {
  await expect(page.locator('#perche')).toHaveText('Per titolo')
  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByLabel('Ordina').selectOption('Per data di aggiunta')
  await page.getByLabel('Solo con edizioni speciali').check()
  await page.keyboard.press('Escape')
  await expect(page.locator('#perche')).toHaveText('Edizioni speciali · per data di aggiunta')
  await cerca(page, 'bosco')
  await expect(schede(page)).toHaveCount(1)
  // i filtri si tolgono senza perdere la ricerca
  await page.getByRole('button', { name: 'Togli filtri' }).click()
  await expect(page.locator('#perche')).toHaveText('Per data di aggiunta')
  await expect(page.getByRole('searchbox')).toHaveValue('bosco')
  await page.getByRole('button', { name: 'Svuota la ricerca' }).click()
  await expect(page.getByRole('searchbox')).toBeFocused()
  await expect(page.getByRole('searchbox')).toHaveValue('')
  await expect(schede(page)).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Svuota la ricerca' })).toHaveCount(0)
})

test('i Funko e i LEGO caricati insieme stanno nella collezione iniziale', async ({ page, github }) => {
  const pezzo = { nome: 'Molo', aggiunta: '2026-12-28', eliminato: false, t: 1 }
  await github.arriva(page, (d) => {
    d.oggetti = { a: { ...pezzo, tipo: 'funko' }, b: { ...pezzo, tipo: 'lego' } }
  })
  await vista(page, 'Cronologia')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Collezione iniziale'])
  await expect(page.getByRole('region', { name: 'Collezione iniziale' })).toContainText(
    '13 volumi · 1 Funko Pop · 1 LEGO',
  )
})

test('scorrendo la cronologia il mese resta in vista', async ({ page, github }) => {
  await github.arriva(page, (d) => {
    for (let n = 1; n <= 20; n++)
      d.serie['x' + n] = { ...d.serie.bosco, titolo: 'Serie ' + n, vol: { 1: [1, Date.UTC(2027, 1, 1 + n)] }, ed: {} }
  })
  await vista(page, 'Cronologia')
  const mese = page.getByRole('heading', { name: 'Febbraio 2027' })
  await expect(mese).toBeVisible()
  await page.getByRole('link', { name: /Serie 10/ }).evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await expect(mese).toBeInViewport({ ratio: 1 })
})

test('un doppio tocco che chiude o apre una finestra non tocca ciò che compare sotto', async ({ page, github }) => {
  await tempiVeri(page)
  // un volume sì e uno no: ovunque arrivi il secondo tocco, segnerebbe un volume o ne aprirebbe uno
  const dispari = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [2 * i + 1, [1, 1] as [1, number]]))
  await github.arriva(page, (d) => void (d.serie.alba.vol = dispari))
  await apriSerie(page, 'alba')
  const dueTocchi = async (l: Locator) => {
    const b = JSON.parse(await misura(l))
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2]
    await page.mouse.click(x, y)
    await page.waitForTimeout(150)
    await page.mouse.click(x, y)
  }
  const segnati = () => {
    const { vol } = github.dati.serie.alba
    return Object.keys(vol).filter((n) => vol[n][0])
  }
  const finestra = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  await expect(finestra.getByLabel('Dal volume')).toHaveValue('400')
  await dueTocchi(finestra.getByRole('button', { name: 'Aggiungi alla collezione' }))
  await expect(messaggio(page)).toContainText('Volume 400 aggiunto')
  await expect(finestra).toBeHidden()

  // dopo mezzo secondo è un tocco nuovo
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Volume 1: Regular' }).click()
  await dueTocchi(finestra.getByRole('button', { name: 'Togli Regular dalla collezione' }))
  await expect(messaggio(page)).toContainText('Volume 1 tolto')
  await expect(finestra).toBeHidden()
  await sincronizzata(page)
  // c'erano anche il 2 e il 4
  expect(segnati()).toEqual(['2', '3', '4', ...Object.keys(dispari).slice(2), '400'])
})

test('un volume saltato che resterebbe da comprare non ha "Togli"', async ({ page, github }) => {
  await github.arriva(page, (d) => void (d.serie.drago.cerca = { '3|Regular': [1, 1], '4|Variant': [1, 1] }))
  await apriSerie(page, 'drago')
  const finestra = page.getByRole('dialog')
  await page.getByRole('button', { name: /^Volume 3:/ }).click()
  await expect(finestra).toContainText('È qui perché stai completando la serie.')
  await expect(finestra.getByRole('button', { name: /^Togli/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Volume 4:/ }).click()
  await expect(finestra.getByRole('button', { name: 'Togli Variant da quelli da comprare' })).toBeVisible()
  await page.keyboard.press('Escape')

  // senza averlo scelto, il 2 c'è già
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  await finestra.getByLabel('Dal volume').fill('2')
  await finestra.getByText('Da comprare', { exact: true }).click()
  await expect(finestra).toContainText('È già in "Da comprare".')
})
