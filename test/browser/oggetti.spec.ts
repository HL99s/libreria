import {
  elimina,
  apri,
  cerca,
  collezione,
  collezioneAperta,
  expect,
  fuoriDiLato,
  messaggio,
  oggetti,
  sincronizzata,
  tempiVeri,
  test,
  vista,
} from './base'
import { misura, telefono } from './misure'
import type { Locator, Page } from '@playwright/test'

const voci = (page: Page) => page.getByRole('list', { name: /^(Funko Pop|LEGO)$/ }).getByRole('listitem')
const inFile = (testo: string) => Object.values(JSON.parse(testo).oggetti) as { nome: string }[]

test.describe('con una collezione', () => {
  test.beforeEach(async ({ page, github }) => {
    github.dati = { ...collezione(), oggetti: oggetti() }
    await apri(page)
  })

  test('ogni collezione mostra solo il suo, e tornando si ritrova quella aperta', async ({ page, github }) => {
    await collezioneAperta(page, 'Funko Pop')
    await expect(voci(page)).toHaveText([/Astronauta.*N\. 12 · Spazio\s*Chase$/, /Bardo.*N\. 105/]) // non quello da comprare
    // l'edizione speciale è in viola su una riga sua
    const edizione = voci(page).first().getByText('Chase', { exact: true })
    await expect(edizione).toHaveCSS('color', 'rgb(106, 60, 196)')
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
    await sincronizzata(page) // una modifica si invia dopo qualche secondo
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

  test('toccando un pezzo si apre la sua pagina, non il modulo', async ({ page, github }) => {
    await collezioneAperta(page, 'Funko Pop')
    await cerca(page, 'bardo')
    await voci(page).getByRole('link').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Bardo' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // solo i dati che ha; senza edizione è una regular
    await expect(page.locator('main dl > div')).toHaveText([
      'Numero105',
      'SerieFiabe',
      'EdizioneRegular',
      'Data di aggiunta9 febbraio 2027',
    ])
    await page.getByRole('button', { name: 'Modifica' }).click()
    const f = page.getByRole('dialog', { name: 'Modifica Funko' })
    await expect(f).toBeVisible()
    await page.goBack() // chiude solo la finestra
    await expect(f).toBeHidden()
    await expect(page.getByRole('heading', { level: 1, name: 'Bardo' })).toBeVisible()
    await page.getByRole('button', { name: 'Indietro' }).click()
    await expect(page.getByRole('searchbox')).toHaveValue('bardo')
    await vista(page, 'Da comprare')
    await page.getByRole('link', { name: 'Cuoco' }).click()
    await expect(page.locator('main header')).toContainText('Funko Pop · Da comprare')
    // "Regular" vale solo per i Funko
    await vista(page, 'Collezione')
    await collezioneAperta(page, 'LEGO')
    await voci(page).getByRole('link', { name: 'Gru' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Gru' })).toBeVisible()
    await expect(page.locator('main dl')).not.toContainText('Edizione')
    await sincronizzata(page) // una modifica si invia dopo qualche secondo
    expect(github.scritture).toBe(0)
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
    // è lo stesso set anche se il nome è scritto in un altro modo
    await f.getByLabel('Nome').fill('Molo')
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f).toContainText('È già nella collezione: Faro.')
    await f.getByLabel('Numero').fill('10002')
    await f.getByLabel('Pezzi').fill('250')
    await f.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(f).toBeHidden()
    // si apre la sua pagina, così si vede com'è entrato
    await expect(page.getByRole('heading', { level: 1, name: 'Molo' })).toBeVisible()
    await page.getByRole('button', { name: 'Indietro' }).click()
    await expect(voci(page)).toHaveCount(3)

    await voci(page).filter({ hasText: 'Molo' }).getByRole('link').click()
    await page.getByRole('button', { name: 'Modifica' }).click()
    f = page.getByRole('dialog', { name: 'Modifica set' })
    await f.getByLabel('Note').fill('In vetrina')
    await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
    await f.getByRole('button', { name: 'Salva' }).click()
    await expect(f).toBeHidden()
    await expect(page.locator('main dl')).toContainText('NoteIn vetrina')
    await page.getByRole('button', { name: 'Indietro' }).click()
    await expect(voci(page).filter({ hasText: 'Molo' }).locator('img')).toHaveCount(1)

    await voci(page).filter({ hasText: 'Gru' }).getByRole('link').click()
    await page.getByRole('button', { name: 'Elimina set' }).click()
    const domanda = page.getByRole('dialog', { name: 'Eliminare il set?' })
    await expect(domanda).toContainText('Elimini Gru dalla collezione.')
    await domanda.getByRole('button', { name: 'Annulla' }).click()
    await expect(domanda).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Gru' })).toBeVisible()
    await elimina(page)
    await expect(voci(page)).toHaveCount(2)
    await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
    await expect(voci(page)).toHaveCount(3)
    await sincronizzata(page)
    expect(inFile(github.file['dati/lego.json'].testo).find((o) => o.nome === 'Molo')).toMatchObject({
      numero: '10002',
      pezzi: 250,
      note: 'In vetrina',
      cop: github.copertine[0].replace('lego/', ''),
    })
    expect(github.copertine[0]).toMatch(/^lego\/molo-10002-\w+\.jpg$/)
    expect(inFile(github.file['dati/funko.json'].testo)).toHaveLength(3)
  })

  test('da comprare: resta al suo posto e un doppio tocco vale uno', async ({ page, github }) => {
    await tempiVeri(page)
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
    await expect(page.locator('main dl').first()).toContainText('Set LEGO2')
    await vista(page, 'Cronologia')
    const mese = page.getByRole('region', { name: 'Febbraio 2027' })
    await expect(mese).toContainText('1 Funko Pop · 1 LEGO')
    await mese.getByRole('link', { name: /Gru/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Gru' })).toBeVisible()
    await page.getByRole('button', { name: 'Indietro' }).click()
    await expect(mese).toBeVisible()
  })

  test('nel riepilogo i Funko hanno i loro numeri, e ogni voce apre ciò che ha contato', async ({ page }) => {
    await vista(page, 'Riepilogo')
    const scelta = page.getByRole('radiogroup', { name: 'Quale collezione' })
    await expect(scelta.getByRole('radio')).toHaveCount(4)
    await scelta.getByText('Funko Pop').click()
    await expect(page.locator('dl[aria-label="Funko Pop"] > div')).toHaveText([
      'Funko Pop2',
      'Serie2',
      'Edizione speciale1',
      'Funko da comprare1',
    ])
    const sezione = (name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name }) })
    await expect(sezione('Funko per serie').getByRole('listitem')).toHaveText(['Fiabe1', 'Spazio1'])
    await expect(sezione('Edizioni speciali').getByRole('listitem')).toHaveText(['Chase1'])
    expect(await fuoriDiLato(page)).toBeLessThanOrEqual(0)
    await page.getByRole('link', { name: /^Fiabe/ }).click()
    await expect(voci(page)).toHaveText([/Bardo/])
    // tornando indietro la scelta si ritrova
    await page.goBack()
    await page.getByRole('link', { name: /^Chase/ }).click()
    await expect(voci(page)).toHaveText([/Astronauta/])
  })

  test('nel riepilogo i LEGO hanno i loro numeri, e ogni voce apre ciò che ha contato', async ({ page, github }) => {
    await github.arriva(page, (d) => {
      Object.assign(d.oggetti!.faro, { pezzi: 11695, t: Date.now() })
      d.oggetti!.molo = { ...d.oggetti!.gru, nome: 'Molo', numero: '10002', cercato: true, t: Date.now() }
    })
    await vista(page, 'Riepilogo')
    const scelta = page.getByRole('radiogroup', { name: 'Quale collezione' })
    await scelta.getByText('LEGO').click()
    await expect(page.locator('dl[aria-label="LEGO"] > div')).toHaveText([
      'Set LEGO2',
      'Tema1',
      'Pezzi in tutto11.995',
      'Set da comprare1',
    ])
    const sezione = (name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name }) })
    const grandi = sezione('Set con più pezzi').getByRole('listitem')
    await expect(grandi).toHaveText(['Faro11.695', 'Gru300'])
    // un numero lungo sta nella sua colonna
    expect(await grandi.locator('b').evaluateAll((l) => l.every((e) => e.scrollWidth <= e.clientWidth))).toBe(true)
    // e le quattro scelte stanno ognuna su una riga
    const alte = await scelta.locator('label').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height))
    expect(new Set(alte).size).toBe(1)
    expect(alte[0]).toBeLessThan(50)
    expect(await fuoriDiLato(page)).toBeLessThanOrEqual(0)
    await sezione('Set per tema').getByRole('link', { name: /^Mare/ }).click()
    await expect(voci(page)).toHaveText([/Faro/])
    await page.goBack()
    await grandi.getByRole('link', { name: /^Gru/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Gru' })).toBeVisible()
  })

  test('con i soli Funko il riepilogo mostra i loro numeri, senza scelta', async ({ page, github }) => {
    await github.arriva(page, (d) => {
      for (const s of Object.values(d.serie)) Object.assign(s, { eliminata: true, t: Date.now() })
      for (const o of [d.oggetti!.faro, d.oggetti!.gru]) Object.assign(o, { eliminato: true, t: Date.now() })
    })
    await vista(page, 'Riepilogo')
    await expect(page.getByRole('radiogroup', { name: 'Quale collezione' })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: 'Funko Pop', exact: true })).toBeVisible()
    await expect(page.locator('dl[aria-label="Funko Pop"] > div').first()).toHaveText('Funko Pop2')
  })

  test('un doppione si può correggere', async ({ page, github }) => {
    await github.arriva(page, (d) => (d.oggetti!.bardo2 = { ...d.oggetti!.bardo, t: Date.now() }))
    await page.goto('/#/oggetto/bardo2')
    await page.getByRole('button', { name: 'Modifica' }).click()
    const f = page.getByRole('dialog', { name: 'Modifica Funko' })
    await f.getByLabel('Note').fill('Doppio')
    await f.getByRole('button', { name: 'Salva' }).click()
    await expect(f).toBeHidden()
    await expect(page.locator('main dl')).toContainText('NoteDoppio')
  })

  test('da comprare: la scheda si apre anche dalla foto', async ({ page }) => {
    await vista(page, 'Da comprare')
    for (const elenco of ['Manga da comprare', 'Funko Pop da comprare']) {
      const voce = page.getByRole('list', { name: elenco }).getByRole('listitem').first()
      // per la tastiera e la lettura dello schermo il collegamento resta uno, il titolo
      await expect(voce.getByRole('link')).toHaveCount(1)
      const titolo = (await voce.getByRole('link').textContent())!
      const foto = (await voce.boundingBox())!
      await page.mouse.click(foto.x + 36, foto.y + 50)
      await expect(page.getByRole('heading', { level: 1, name: titolo })).toBeVisible()
      await page.getByRole('button', { name: 'Indietro' }).click()
    }
  })

  test('il pulsante di un pezzo da comprare dice cosa fa, e resta largo uguale', async ({ page }) => {
    await vista(page, 'Da comprare')
    const cuoco = page.getByRole('button', { name: /comprato.*Cuoco/i })
    await expect(cuoco.getByText('Segna come comprato')).toBeVisible()
    const largo = async () => (await cuoco.boundingBox())!.width
    const prima = await largo()
    await cuoco.click()
    await expect(cuoco.getByText('Segna come comprato')).toBeHidden()
    await expect(cuoco.getByText('Comprato', { exact: true })).toBeVisible()
    expect(await largo()).toBe(prima)
    // aprendo la scheda e tornando la spunta resta; da un'altra sezione no
    await page.getByRole('link', { name: 'Cuoco' }).click()
    await page.getByRole('button', { name: 'Indietro' }).click()
    await expect(cuoco.getByText('Comprato', { exact: true })).toBeVisible()
    await vista(page, 'Riepilogo')
    await vista(page, 'Da comprare')
    await expect(cuoco).toHaveCount(0)
  })

  test("una ricerca senza risultati dice se il pezzo è da comprare o in un'altra collezione", async ({ page }) => {
    await collezioneAperta(page, 'Funko Pop')
    await cerca(page, 'cuoco')
    await expect(page.getByRole('link', { name: 'Da comprare: 1' })).toHaveAttribute('href', '#/comprare')
    await cerca(page, 'faro')
    await page.getByRole('link', { name: 'LEGO: 1' }).click()
    await expect(page.getByRole('searchbox')).toHaveValue('faro')
    await expect(voci(page)).toHaveCount(1)
    await cerca(page, 'zzz')
    await expect(page.getByText('Nessun risultato.')).toBeVisible()
  })

  test('ciò che si ha già non si può spostare tra le cose da comprare', async ({ page }) => {
    const dove = page.getByRole('dialog').getByRole('radiogroup', { name: 'Dove' })
    for (const [collezione, nome] of [
      ['Funko Pop', 'Bardo'],
      ['LEGO', 'Gru'],
    ]) {
      await collezioneAperta(page, collezione)
      await page.getByRole('link', { name: nome }).click()
      await page.getByRole('button', { name: 'Modifica' }).click()
      await expect(page.getByRole('dialog').getByLabel('Data di aggiunta')).toBeEnabled()
      await expect(dove, nome).toHaveCount(0)
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Indietro' }).click()
    }
    // aggiungendone uno si sceglie ancora
    await page.getByRole('button', { name: 'Aggiungi set' }).click()
    await expect(dove).toBeVisible()
  })

  test('uscendo dal modulo cambiato si chiede conferma', async ({ page }) => {
    await collezioneAperta(page, 'Funko Pop')
    await voci(page).getByRole('link', { name: /Bardo/ }).click()
    await page.getByRole('button', { name: 'Modifica' }).click()
    const f = page.getByRole('dialog', { name: 'Modifica Funko' })
    const domanda = page.getByRole('dialog', { name: 'Modifiche non salvate' })
    await f.getByLabel('Note').fill('Prova')
    await page.goBack()
    await domanda.getByRole('button', { name: 'Continua a modificare' }).click()
    await expect(f.getByLabel('Note')).toHaveValue('Prova')
    await page.keyboard.press('Escape')
    await domanda.getByRole('button', { name: 'Esci senza salvare' }).click()
    await expect(f).toBeHidden()
    await expect(page.locator('main dl')).not.toContainText('Prova')
  })

  test('una scheda che non esiste riporta alla collezione', async ({ page }) => {
    for (const [a, titolo] of [
      ['oggetto', 'Funko o LEGO non trovato'],
      ['serie', 'Serie non trovata'],
    ]) {
      await page.goto(`/#/${a}/nessuna`)
      await expect(page.getByRole('heading', { level: 1, name: titolo })).toBeVisible()
      await page.getByRole('link', { name: 'Vai alla collezione' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Collezione' })).toBeVisible()
    }
  })

  test('la scheda resta della stessa misura', async ({ page }) => {
    await vista(page, 'Da comprare')
    await page.getByRole('link', { name: 'Cuoco' }).click()
    await page.getByRole('button', { name: 'Modifica' }).click()
    const f = page.getByRole('dialog', { name: 'Modifica Funko' })
    await expect(f.getByRole('button', { name: 'Salva' })).toBeInViewport({ ratio: 1 })
    const prima = await misura(f)
    await f.getByText('Nella collezione', { exact: true }).click()
    await f.getByLabel('Nome').fill('')
    await f.getByRole('button', { name: 'Salva' }).click()
    await expect(f).toContainText('Scrivi il nome.')
    expect(await misura(f)).toBe(prima)
  })

  test('si segna come comprato anche dalla sua pagina, e si può annullare', async ({ page, github }) => {
    await vista(page, 'Da comprare')
    await page.getByRole('link', { name: 'Cuoco' }).click()
    // esatto: nell'elenco da cui si arriva i pulsanti dicono anche di quale pezzo
    const comprato = page.getByRole('main').getByRole('button', { name: 'Segna come comprato', exact: true })
    await comprato.click()
    await expect(comprato).toHaveCount(0)
    await expect(page.locator('main dl')).toContainText('Data di aggiunta')
    await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
    await expect(comprato).toBeVisible()
    await comprato.click()
    await sincronizzata(page)
    expect(github.dati.oggetti!.cuoco).not.toHaveProperty('cercato')
  })

  test('"Annulla" resta intero anche con un nome lungo', async ({ page, github }) => {
    await github.arriva(page, (d) => {
      d.oggetti!.bardo = { ...d.oggetti!.bardo, nome: 'Bardo errante con liuto e mantello da viaggio', t: Date.now() }
    })
    await collezioneAperta(page, 'Funko Pop')
    await voci(page)
      .getByRole('link', { name: /Bardo errante/ })
      .click()
    await elimina(page)
    const annulla = messaggio(page).getByRole('button', { name: 'Annulla' })
    await expect(annulla).toBeVisible()
    // la scritta, quando non ci sta, è tagliata dal suo contenitore
    const taglio = await annulla.getByText('Annulla').evaluate((e) => e.scrollWidth - e.clientWidth)
    expect(taglio).toBeLessThanOrEqual(0)
  })

  test('i dati si leggono anche in una finestra stretta', async ({ page }) => {
    await page.goto('/#/oggetto/bardo')
    for (const width of [800, 852, 950]) {
      await page.setViewportSize({ width, height: 600 })
      const largo = await page
        .locator('main dd')
        .first()
        .evaluate((e) => e.clientWidth)
      expect.soft(largo, `${width}`).toBeGreaterThan(110)
      expect.soft(await fuoriDiLato(page)).toBeLessThanOrEqual(0)
    }
  })

  test("da comprare: un'edizione dal nome lungo non allarga la pagina, e il messaggio non copre l'ultimo", async ({
    page,
    github,
  }) => {
    await github.arriva(page, (d) => {
      d.serie.eco.cerca!['3|Limited con cofanetto, cartoline e segnalibro'] = [1, Date.now()]
    })
    await vista(page, 'Da comprare')
    const lungo = page.getByRole('button', { name: /volume 3 Limited con cofanetto/ })
    await expect(lungo).toBeVisible()
    if (telefono(page)) await page.setViewportSize({ width: 360, height: 700 })
    expect(await fuoriDiLato(page)).toBeLessThanOrEqual(0)
    await lungo.click()
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    const ultimo = (await page.getByRole('button', { name: /comprato: Cuoco/ }).boundingBox())!
    const avviso = (await messaggio(page).locator('> div').boundingBox())!
    expect(ultimo.y + ultimo.height).toBeLessThanOrEqual(avviso.y)
  })

  test('errori, interruttori, caselle, campi e scelte si distinguono dallo sfondo nei due temi', async ({ page }) => {
    const contrasto = (l: Locator, quale: 'color' | 'backgroundColor' | 'borderTopColor') =>
      l.evaluate((e, k) => {
        const luce = (c: string) =>
          c
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map((x) => +x / 255)
            .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
            .reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0)
        let dietro = e.parentElement
        while (dietro && getComputedStyle(dietro).backgroundColor.endsWith(', 0)')) dietro = dietro.parentElement
        const [a, b] = [getComputedStyle(e)[k], getComputedStyle(dietro!).backgroundColor].map(luce)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }, quale)
    for (const tema of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' })
      const interruttore = page.getByRole('switch', { name: 'Sto completando' }).locator('+ *')
      await page.goto('/#/serie/alba')
      expect.soft(await contrasto(interruttore, 'backgroundColor'), 'interruttore ' + tema).toBeGreaterThan(3)
      await page.goto('/#/serie/bosco')
      expect.soft(await contrasto(interruttore, 'backgroundColor'), 'disattivato ' + tema).toBeGreaterThan(1.25)
      const scritta = page.locator('label', { hasText: 'Sto completando' })
      expect.soft(await contrasto(scritta, 'color'), 'scritta disattivata ' + tema).toBeGreaterThan(3)
      const manca = page
        .getByRole('listitem')
        .filter({ hasText: /^Manca$/ })
        .locator('i')
      expect.soft(await contrasto(manca, 'borderTopColor'), 'volume mancante ' + tema).toBeGreaterThan(1.6)
      await page.goto('/#/')
      const barra = page.getByRole('radiogroup', { name: 'Quale collezione' })
      expect.soft(await contrasto(barra, 'backgroundColor'), 'barra ' + tema).toBeGreaterThan(1.15)
      const scelta = barra.locator('.mantine-SegmentedControl-indicator')
      expect.soft(await contrasto(scelta, 'backgroundColor'), 'voce scelta ' + tema).toBeGreaterThan(1.3)
      await page.getByRole('button', { name: 'Filtri' }).click()
      const casella = page.getByRole('checkbox', { name: 'Solo con un volume' })
      expect.soft(await contrasto(casella, 'borderTopColor'), 'casella ' + tema).toBeGreaterThan(3)
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Aggiungi serie' }).click()
      const genere = page.locator('.mantine-Chip-label', { hasText: 'Avventura' })
      expect.soft(await contrasto(genere, 'backgroundColor'), 'genere ' + tema).toBeGreaterThan(1.3)
      const campo = page.getByLabel('Editore')
      expect.soft(await contrasto(campo, 'borderTopColor'), 'campo ' + tema).toBeGreaterThan(1.8)
      const pulsante = page.getByRole('button', { name: 'Scegli copertina' })
      expect.soft(await contrasto(pulsante, 'borderTopColor'), 'pulsante ' + tema).toBeGreaterThan(1.8)
      await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
      const errore = page.getByText('Scrivi il titolo.')
      expect.soft(await contrasto(errore, 'color'), 'errore ' + tema).toBeGreaterThan(4.5)
      await page.keyboard.press('Escape')
    }
  })
})
