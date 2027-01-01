import type { Page } from '@playwright/test'
import {
  elimina,
  apri,
  apriSerie,
  CHIAVE,
  collezione,
  copia,
  expect,
  oggetti,
  schede,
  sincronizzata,
  vista,
} from './base'
import { test, testConProfilo } from './base'
import { collezioneDemo } from '../../src/demo/dati'
import { elenco } from '../../src/domain/serie'

const manga = elenco(collezioneDemo(), 'manga')

const barra = (p: Page) => p.getByRole('region', { name: 'Demo' })
/** Il pulsante c'è solo nella schermata di accesso: con la chiave collegata si passa dall'indirizzo. */
async function apriDemo(p: Page) {
  await p.goto('/?demo')
  await expect(barra(p)).toBeVisible()
}
/** Tutto ciò che la demo potrebbe toccare. */
const veri = (p: Page) =>
  p.evaluate(async () => {
    const c = await caches.open('copertine')
    const foto: Record<string, number> = {}
    for (const r of await c.keys()) foto[r.url] = (await (await c.match(r))!.arrayBuffer()).byteLength
    return { memoria: Object.entries(localStorage).sort(), foto, cache: await caches.keys() }
  })

// la prova più importante: usa tutta la demo con la collezione vera aperta accanto
testConProfilo('la demo non tocca nulla di vero', async ({ page, context, github }) => {
  test.setTimeout(60_000)
  github.dati = { ...collezione(), oggetti: oggetti() }
  await apri(page)
  await expect.poll(async () => Object.keys((await veri(page)).foto)).toHaveLength(2)
  const prima = await veri(page)

  const d = await context.newPage()
  await d.goto('/')
  await sincronizzata(d)
  await expect(schede(d).locator('img')).toHaveCount(2)
  let richieste = 0
  const errori: string[] = []
  d.on('pageerror', (e) => errori.push(e.message))
  await apriDemo(d)
  d.on('request', (r) => void (richieste += +r.url().includes('github.com')))
  await sincronizzata(d)
  await vista(d, 'Collezione')
  await expect(schede(d)).toHaveCount(manga.length)
  await expect(schede(d).locator('img')).toHaveCount(manga.filter(([, s]) => s.cop).length)

  // tema, serie e foto nuove, che restano dopo una ricarica
  await vista(d, 'Impostazioni')
  await d.getByText('Scuro', { exact: true }).click()
  await vista(d, 'Collezione')
  await d.getByRole('button', { name: 'Aggiungi serie' }).click()
  const f = d.getByRole('dialog')
  await f.getByLabel('Titolo', { exact: true }).fill('Prova demo')
  await f.locator('input[type=file]').setInputFiles('public/icona-512.png')
  await expect(f.getByRole('button', { name: 'Togli' })).toBeVisible()
  await d.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  const foto = d.getByRole('button', { name: 'Ingrandisci la foto di Prova demo' })
  await expect(foto).toBeVisible()
  await sincronizzata(d)
  await d.reload()
  await expect(foto).toBeVisible()

  // l'esportazione non si confonde con una copia vera
  await vista(d, 'Impostazioni')
  await d.evaluate(() => (navigator.canShare = () => false))
  await d.getByRole('button', { name: 'Esporta la collezione' }).click()
  const scaricato = d.waitForEvent('download')
  await d.getByRole('dialog').getByRole('button', { name: 'Esporta', exact: true }).click()
  expect((await scaricato).suggestedFilename()).toMatch(/^libreria-demo-/)
  await expect(d.getByRole('dialog')).toBeHidden()

  // scollega, chiave vera, senza GitHub, importa, elimina, chiave della demo
  await d.getByRole('button', { name: /^Scollega/ }).click()
  await d.getByRole('dialog').getByRole('button', { name: 'Scollega', exact: true }).click()
  const chiave = d.getByLabel('Chiave di accesso', { exact: true })
  await chiave.fill(CHIAVE)
  await d.getByRole('button', { name: 'Collega', exact: true }).click()
  await expect(d.getByRole('alert')).toContainText('non valida')
  await d.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(d, 'Impostazioni')
  await d.getByRole('button', { name: 'Importa una copia' }).click()
  await d.locator('input[type=file]').setInputFiles(copia())
  await d.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(d.getByRole('dialog')).toBeHidden()
  await vista(d, 'Collezione')
  await expect(schede(d)).toHaveCount(4)
  await vista(d, 'Impostazioni')
  await d.getByRole('button', { name: /^Elimina da/ }).click()
  await d.getByRole('dialog').getByRole('button', { name: 'Elimina', exact: true }).click()
  await chiave.fill('demo')
  await d.getByRole('button', { name: 'Collega', exact: true }).click()
  await sincronizzata(d)

  expect(await veri(page)).toEqual(prima)
  expect(richieste).toBe(0)
  expect(errori).toEqual([])
  expect(github.scritture).toBe(0)

  // ciò che cambia accanto non arriva nella demo, e uscendo si ritrova la collezione vera
  await page.evaluate(() =>
    localStorage.setItem('manga', localStorage.getItem('manga')!.replace('Bosco', 'Bosco vero')),
  )
  await expect(barra(d)).toBeVisible()
  await vista(d, 'Collezione')
  await expect(schede(d)).toHaveCount(manga.length + 1) // con quella aggiunta
  await barra(d).getByRole('button', { name: 'Esci' }).click()
  await expect(barra(d)).toHaveCount(0)
  await vista(d, 'Collezione')
  await expect(schede(d)).toHaveCount(4)
  expect(await d.evaluate(() => Object.keys(sessionStorage).filter((k) => !k.startsWith('react-router')))).toEqual([])
})

test('una copia esportata dalla demo si importa solo lì, anche con un altro nome', async ({ page }) => {
  await page.goto('/?demo')
  await vista(page, 'Impostazioni')
  await page.evaluate(() => (navigator.canShare = () => false))
  await page.getByRole('button', { name: 'Esporta la collezione' }).click()
  const scaricato = page.waitForEvent('download')
  await page.getByRole('dialog').getByRole('button', { name: 'Esporta', exact: true }).click()
  const file = test.info().outputPath('libreria-2026-12-31.zip')
  await (await scaricato).saveAs(file)

  const f = page.getByRole('dialog', { name: 'Importa una copia' })
  async function scegli() {
    await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
    await vista(page, 'Collezione')
    await page.getByRole('button', { name: 'Importa una copia' }).click()
    await f.locator('input[type=file]').setInputFiles(file)
  }
  await page.goto('/')
  await scegli()
  await expect(f.getByRole('status')).toContainText('viene dalla demo')
  await expect(f.getByRole('button', { name: 'Importa', exact: true })).toHaveCount(0)

  await page.goto('/?demo')
  await vista(page, 'Impostazioni')
  await page.getByRole('button', { name: /^Scollega/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Scollega', exact: true }).click()
  await scegli()
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(schede(page)).toHaveCount(manga.length)
})

test('dalla demo il browser blocca GitHub anche per vie non previste', async ({ browser }) => {
  // non la pagina della prova, che considera un errore ogni blocco
  const c = await browser.newContext({ serviceWorkers: 'block' })
  const page = await c.newPage()
  await page.route('https://api.github.com/**', (r) =>
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'passata' }),
  )
  await page.goto('/?demo')
  await expect(barra(page)).toBeVisible()
  const esito = await page.evaluate(
    () =>
      new Promise((f) => {
        const x = new XMLHttpRequest()
        x.onload = () => f(x.responseText)
        x.onerror = () => f('bloccata')
        x.open('GET', 'https://api.github.com/zen')
        x.send()
      }),
  )
  expect(esito).toBe('bloccata')
  await c.close()
})

test('una modifica vera non ancora inviata parte uscendo dalla demo', async ({ page, github }) => {
  await apri(page)
  await apriSerie(page, 'Bosco')
  await page.clock.install() // ferma l'invio programmato
  await page.getByRole('switch', { name: 'Serie completa' }).click()
  await apriDemo(page)
  expect(github.scritture).toBe(0)
  await barra(page).getByRole('button', { name: 'Esci' }).click()
  await expect.poll(() => github.scritture).toBe(1)
  expect(github.dati.serie.bosco.conclusa).toBe(false)
})

test('dalla schermata di accesso, sempre da capo, con il tema scelto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mantine-color-scheme-value', 'dark'))
  await page.goto('/')
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Apri la demo' }).click()
    await expect(schede(page)).toHaveCount(manga.length)
    await expect(page.locator('html')).toHaveAttribute('data-mantine-color-scheme', 'dark')
    await schede(page).first().getByRole('link').click()
    await elimina(page)
    await expect(schede(page)).toHaveCount(manga.length - 1)
    // la scritta non copre "Annulla" né la barra
    const [annulla, demo] = [page.getByRole('status').getByRole('button', { name: 'Annulla' }), barra(page)]
    const [a, b] = [(await annulla.boundingBox())!, (await demo.boundingBox())!]
    expect(a.y + a.height).toBeLessThanOrEqual(b.y)
    await demo.getByRole('button', { name: 'Esci' }).click()
  }
  await expect(page.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
})

test('uscendo si torna alla pagina di partenza, e "Indietro" non riapre la demo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  await vista(page, 'Impostazioni')
  // la demo si apre solo da qui
  await expect(page.getByRole('button', { name: 'Apri la demo' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Torna alla schermata iniziale' }).click()
  await page.getByRole('button', { name: 'Apri la demo' }).click()
  await vista(page, 'Collezione')
  await schede(page).first().getByRole('link').click()
  // una ricarica, come quella di "Scollega", non fa perdere il conto
  await page.reload()
  await vista(page, 'Da comprare')
  await barra(page).getByRole('button', { name: 'Esci' }).click()
  for (let i = 0; i < 2; i++) {
    await expect(page.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
    await expect(barra(page)).toHaveCount(0)
    if (!i) await page.goBack()
  }
})

test('aperta dal suo indirizzo, uscendo si va alla collezione', async ({ page }) => {
  await page.goto('/?demo')
  await vista(page, 'Riepilogo')
  await barra(page).getByRole('button', { name: 'Esci' }).click()
  await expect(barra(page)).toHaveCount(0)
  await expect(page.getByLabel('Chiave di accesso', { exact: true })).toBeVisible()
})
