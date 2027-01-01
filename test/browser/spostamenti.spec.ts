import type { Locator, Page } from '@playwright/test'
import { aggiungiVolume, apri, apriSerie, collezione, collezioneAperta, copia, expect, modificaSerie } from './base'
import { messaggio, oggetti, sincronizzata, test, vista } from './base'

// Niente si sposta sotto il dito: ciò che si tocca, e ciò che gli sta intorno, resta dov'era.
const telefono = (page: Page) => page.viewportSize()!.width < 800
/** Dove sta sullo schermo. */
const posto = async (l: Locator) => {
  const { x, y, width } = (await l.boundingBox())!
  return [x, y, width].map(Math.round)
}
const T = Date.UTC(2027, 1, 10, 12)
const volumi = (n: number, senza = 0) =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => i + 1)
      .filter((x) => x !== senza)
      .map((x) => [x, [1, T] as [1, number]]),
  )
/** Segna le altezze che un elemento prende da qui in poi; la funzione restituita le dice. */
async function altezze(l: Locator) {
  const viste = await l.evaluateHandle((e) => {
    const viste: number[] = []
    new ResizeObserver(() => viste.push(Math.round(e.getBoundingClientRect().height))).observe(e)
    return viste
  })
  return () => viste.evaluate((v) => [Math.min(...v), Math.max(...v)])
}

test.beforeEach(async ({ page, github }) => {
  github.dati = { ...collezione(), oggetti: oggetti() }
  await apri(page)
})

test('"Serie completa" resta sotto il dito, attivandola e disattivandola in fondo alla pagina', async ({
  page,
  github,
}) => {
  // il volume da aggiungere è da solo sull'ultima riga, almeno a una di queste larghezze
  for (const n of [12, 18, 36]) {
    github.altroDispositivo((d) => {
      d.serie.drago = { ...d.serie.drago, segui: false, vol: volumi(n), t: Date.now() }
    })
    await page.goto('/')
    await page.reload()
    await sincronizzata(page)
    await apriSerie(page, 'drago')
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    const completa = page.getByRole('switch', { name: 'Serie completa' })
    const prima = await posto(completa)
    await completa.click()
    await expect(page.getByText(`Hai tutti e ${n} i volumi`)).toBeVisible()
    await expect(page.getByRole('switch', { name: 'Sto completando' })).toBeDisabled()
    expect.soft(await posto(completa), `${n}, attivata`).toEqual(prima)
    await completa.click()
    await expect(page.getByRole('button', { name: `Aggiungi il volume ${n + 1}` })).toBeVisible()
    expect.soft(await posto(completa), `${n}, disattivata`).toEqual(prima)
  }
})

test('segnando volumi la griglia non si sposta, anche se la frase in alto cambia', async ({ page, github }) => {
  github.altroDispositivo((d) => {
    d.serie.drago = { ...d.serie.drago, segui: false, vol: volumi(30, 15), ed: { '|Fanbook': [1, T] }, t: Date.now() }
    d.serie.nuova = { ...d.serie.bosco, titolo: 'Nuova', conclusa: false, vol: {}, ed: {}, t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  await apriSerie(page, 'drago')
  const uno = page.getByRole('button', { name: /^Volume 1:/ })
  await expect(page.getByText("29 volumi diversi, dall'1 al 30 (manca il 15)")).toBeVisible()
  const prima = await posto(uno)
  await page.getByRole('button', { name: 'Volume 15: manca' }).click()
  await expect(page.getByText("30 volumi diversi, dall'1 al 30", { exact: true })).toBeVisible()
  expect.soft(await posto(uno)).toEqual(prima)

  await apriSerie(page, 'nuova')
  const griglia = page.getByRole('list', { name: 'Volumi' })
  await expect(page.getByText('Ancora nessun volume')).toBeVisible()
  const vuota = await posto(griglia)
  for (const n of [1, 2]) {
    await page.getByRole('button', { name: `Aggiungi il volume ${n}` }).click()
    await expect(page.getByRole('button', { name: `Volume ${n}: Regular` })).toBeVisible()
    expect.soft(await posto(griglia), `volume ${n}`).toEqual(vuota)
  }
})

test('"Annulla" resta fermo quando manca la rete', async ({ page, context }) => {
  test.skip(!telefono(page), "sul PC l'avviso sta nella barra laterale")
  await vista(page, 'Da comprare')
  await context.setOffline(true)
  await page.route('https://api.github.com/**', (r) => r.abort())
  await page
    .getByRole('button', { name: /: volume 2 Regular/ })
    .first()
    .click()
  const annulla = messaggio(page).getByRole('button', { name: 'Annulla' })
  const prima = await posto(annulla)
  await expect(page.getByRole('status').filter({ hasText: 'Nessuna connessione' })).toBeVisible()
  expect(await posto(annulla)).toEqual(prima)
})

test('un errore passeggero di GitHub non sposta la pagina, e sparisce da solo', async ({ page, github }) => {
  const titolo = page.getByRole('heading', { level: 1 })
  const prima = await posto(titolo)
  await page.route('https://api.github.com/**', (r) =>
    r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, json: {} }),
  )
  await aggiungiVolume(page, 'alba', '7')
  await vista(page, 'Collezione')
  await expect(page.locator('#stato')).toHaveText('GitHub ha risposto con un errore (500) · modifiche da inviare', {
    timeout: 10_000,
  })
  await expect(page.getByRole('main').getByRole('button', { name: 'Riprova' })).toHaveCount(0)
  expect(await posto(titolo)).toEqual(prima)
  const avviso = page.getByRole('status').filter({ hasText: 'GitHub in errore (500) · modifiche da inviare' })
  if (telefono(page)) {
    await expect(avviso).toBeVisible()
    expect(await avviso.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
  }
  await page.unroute('https://api.github.com/**')
  await github.collega(page)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await sincronizzata(page)
  await expect(avviso).toBeHidden()
})

test("nel Riepilogo scegliendo la collezione il selettore resta dov'è", async ({ page, github }) => {
  github.altroDispositivo((d) => {
    for (let i = 0; i < 30; i++)
      d.serie['x' + i] = { ...d.serie.alba, titolo: 'Serie ' + i, editore: 'Editore ' + i, t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  await vista(page, 'Riepilogo')
  const novel = page.getByText('Light novel', { exact: true }).last()
  await novel.evaluate((e) => scrollTo(0, e.getBoundingClientRect().y + scrollY - 40))
  const prima = await posto(novel)
  await novel.click()
  await expect(page.getByRole('radio', { name: 'Light novel' })).toBeChecked()
  expect(await posto(novel)).toEqual(prima)
})

test('nei moduli foto ed errori non spostano campi e pulsanti', async ({ page, github }) => {
  github.guastoCopertine = 500
  github.altroDispositivo((d) => {
    d.oggetti!.bardo = { ...d.oggetti!.bardo, cop: 'bardo-a.jpg', t: Date.now() }
  })
  await page.reload()
  await sincronizzata(page)
  await page.goto('/#/oggetto/bardo')
  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog', { name: /^Modifica/ })
  const parti = () =>
    Promise.all(
      [
        f.getByRole('button', { name: 'Scegli foto' }),
        f.getByLabel('Numero'),
        f.getByLabel('Note'),
        f.getByRole('button', { name: 'Salva' }),
      ].map(posto),
    )
  await expect(f.getByRole('button', { name: 'Togli' })).toBeVisible()
  await expect(f).toHaveCSS('opacity', '1')
  const prima = await parti()
  await f.getByRole('button', { name: 'Togli' }).click()
  await expect(f.getByRole('button', { name: 'Rimetti quella di prima' })).toBeVisible()
  expect.soft(await parti(), 'foto tolta').toEqual(prima)
  await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
  await expect(f.getByRole('button', { name: 'Scegli foto' })).toBeEnabled()
  expect.soft(await parti(), 'foto scelta').toEqual(prima)

  await f.getByLabel('Nome').fill('')
  await f.getByRole('button', { name: 'Salva' }).click()
  await expect(f.getByText('Scrivi il nome.')).toBeVisible()
  expect.soft(await parti(), 'nome mancante').toEqual(prima)
  await f.getByLabel('Nome').fill('Bardo')

  const salva = f.getByRole('button', { name: 'Salva' })
  await salva.click()
  await expect(f.getByText(/rinuncia alla foto nuova/)).toBeVisible()
  expect.soft(await posto(salva), 'foto non inviata').toEqual(prima[3])
})

test("anche nel modulo delle serie l'errore sul titolo non sposta gli altri campi", async ({ page }) => {
  const f = await modificaSerie(page, 'alba')
  const editore = f.getByLabel('Editore')
  await expect(f).toHaveCSS('opacity', '1')
  const prima = await posto(editore)
  await f.getByLabel('Titolo', { exact: true }).fill('')
  await f.getByRole('button', { name: 'Salva' }).click()
  const errore = f.getByText('Scrivi il titolo.')
  await expect(errore).toBeVisible()
  expect.soft(await posto(editore)).toEqual(prima)
  // non finisce sotto il campo né sopra la copertina
  const e = (await errore.boundingBox())!
  const campo = (await f.getByLabel('Titolo', { exact: true }).boundingBox())!
  const copertina = (await f.getByRole('group', { name: 'Copertina' }).boundingBox())!
  expect.soft(e.y).toBeGreaterThanOrEqual(campo.y + campo.height)
  expect.soft(e.y + e.height).toBeLessThanOrEqual(copertina.y + 1.5)
})

test('sul PC il numero dei filtri attivi non spinge ciò che sta accanto', async ({ page }) => {
  test.skip(telefono(page), 'sul telefono accanto c’è solo la ricerca')
  const situazione = page.getByRole('radiogroup', { name: 'Situazione' })
  const ricerca = page.getByRole('searchbox')
  const prima = [await posto(situazione), await posto(ricerca)]
  await page.goto('/#/?speciali=si&uno=si')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Filtri (2)' })).toBeVisible()
  expect.soft([await posto(situazione), await posto(ricerca)]).toEqual(prima)
  await collezioneAperta(page, 'Funko Pop')
  expect.soft(await posto(ricerca)).toEqual(prima[1])
})

test('col carattere ingrandito la riga della situazione non si taglia', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1000 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '24px'))
  const taglio = await page
    .getByRole('radiogroup', { name: 'Situazione' })
    .evaluate((e) => e.scrollHeight - e.clientHeight)
  expect.soft(taglio).toBeLessThanOrEqual(1)
  await collezioneAperta(page, 'Funko Pop')
  const menu = (await page.getByRole('combobox', { name: 'Serie' }).boundingBox())!
  const quante = (await page.locator('#quante').boundingBox())!
  expect.soft(menu.y + menu.height + 8).toBeLessThanOrEqual(quante.y)
})

test('riprovando a esportare la finestra non cambia altezza', async ({ page }) => {
  await page.route('**/copertine/manga/eco-a.jpg', (r) => r.abort())
  // arrivata prima, sarebbe già sul dispositivo
  await page.evaluate(() => caches.delete('copertine'))
  await page.reload()
  await sincronizzata(page)
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: 'Esporta la collezione' }).click()
  const f = page.getByRole('dialog', { name: 'Esporta la collezione' })
  await f.getByRole('button', { name: 'Esporta', exact: true }).click()
  const riprova = f.getByRole('button', { name: 'Riprova' })
  await expect(riprova).toBeVisible()
  const viste = await altezze(f)
  // abbastanza lenta da vedersi
  await page.route('**/copertine/manga/*.jpg', async (r) => {
    await new Promise((fine) => setTimeout(fine, 300))
    await r.abort()
  })
  await riprova.click()
  await expect(f.getByRole('status')).toContainText('Preparo le foto')
  await expect(f.getByRole('status')).toContainText('Foto non disponibili')
  const [min, max] = await viste()
  expect(max - min).toBeLessThanOrEqual(1)
})

test('scegliendo un altro file da importare la finestra non si rimpicciolisce', async ({ page }) => {
  await page.evaluate(() => localStorage.clear())
  await page.addInitScript(() => {
    localStorage.clear()
    localStorage.setItem('soloQui', '1')
  })
  await page.goto('/')
  await page.reload()
  await page.getByRole('button', { name: 'Importa una copia' }).click()
  const f = page.getByRole('dialog', { name: 'Importa una copia' })
  const scegli = (x: Parameters<Locator['setInputFiles']>[0]) => f.locator('input[type=file]').setInputFiles(x)
  await scegli(copia())
  await expect(f.getByText(/Nel file:/)).toBeVisible()
  const viste = await altezze(f)
  // abbastanza lenta da vedersi
  await page.evaluate(() => {
    const vero = Blob.prototype.arrayBuffer
    Blob.prototype.arrayBuffer = async function () {
      await new Promise((fine) => setTimeout(fine, 300))
      return vero.call(this)
    }
  })
  await scegli(copia({ ...collezione(), oggetti: {} }))
  await expect(f.getByText(/Nel file:/)).not.toContainText('Funko')
  const [min, max] = await viste()
  expect.soft(max - min).toBeLessThanOrEqual(30) // una riga di testo in meno
  // un file sbagliato toglie quello di prima: non si deve poter importare per errore
  await scegli({ name: 'x.zip', mimeType: 'application/zip', buffer: Buffer.from('no') })
  await expect(f.getByRole('button', { name: 'Scegli il file' })).toBeVisible()
  await expect(f.getByText(/Nel file:/)).toHaveCount(0)
})
