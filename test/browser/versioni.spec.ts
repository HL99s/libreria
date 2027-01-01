// Passaggio da una versione pubblicata alla successiva e apertura senza rete, con il service worker vero.
import { createServer, type Server } from 'node:http'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Page } from '@playwright/test'
import { apriSerie, collezione, expect, schede, test } from './base'

const TIPI: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
let server: Server
let indirizzo: string
let versione: number
let paginaVecchia: boolean
/** Il JavaScript della versione nuova non arriva mai. */
let appesa: boolean

test.use({ serviceWorkers: 'allow' })
test.beforeEach(async () => {
  versione = 1
  paginaVecchia = false
  appesa = false
  server = createServer((r, w) => {
    const nome = new URL(r.url!, 'http://x').pathname.slice(1) || 'index.html'
    if (appesa && nome.endsWith('seconda.js')) return
    // come in una pubblicazione vera, la versione successiva ha un JavaScript con un altro nome
    const js = readdirSync('dist/assets').find((f) => f.endsWith('.js'))!
    const file = join('dist', versione > 1 ? nome.replace('seconda.js', js) : nome)
    if (!existsSync(file)) return w.writeHead(404).end()
    let corpo: string | Buffer = readFileSync(file)
    // la versione successiva ha un'impronta diversa e si riconosce dal titolo
    if (versione > 1 && nome === 'sw.js')
      corpo = corpo
        .toString()
        .replace(/VERSIONE = "\w+"/, 'VERSIONE = "seconda"')
        .replace(js, 'seconda.js')
    if (versione > 1 && nome === 'index.html' && !paginaVecchia)
      corpo = corpo.toString().replace('<title>Libreria', '<title>Seconda').replace(js, 'seconda.js')
    w.writeHead(200, { 'content-type': TIPI[extname(nome)] }).end(corpo)
  })
  await new Promise<void>((f) => server.listen(0, '127.0.0.1', f))
  indirizzo = `http://127.0.0.1:${(server.address() as { port: number }).port}/`
})
test.afterEach(() => {
  server.closeAllConnections()
  server.close()
})

async function apriVersioneUno(page: Page) {
  await page.addInitScript((d) => {
    localStorage.setItem('soloQui', '1')
    if (!localStorage.getItem('manga')) localStorage.setItem('manga', d)
  }, JSON.stringify(collezione()))
  await page.goto(indirizzo)
  await page.waitForFunction(() => navigator.serviceWorker.controller)
}

test('non installa una pagina rimasta alla versione precedente', async ({ page }) => {
  await apriVersioneUno(page)
  versione = 2
  paginaVecchia = true // GitHub Pages può servirla per qualche minuto dopo la pubblicazione
  const esito = await page.evaluate(async () => {
    const reg = (await navigator.serviceWorker.getRegistration())!
    const nuovo = new Promise<ServiceWorker>((f) =>
      reg.addEventListener('updatefound', () => f(reg.installing!), { once: true }),
    )
    reg.update().catch(() => {})
    const sw = await nuovo
    return new Promise((f) => {
      const guarda = () => (sw.state === 'installed' || sw.state === 'redundant') && f(sw.state)
      sw.addEventListener('statechange', guarda)
      guarda()
    })
  })
  expect(esito).toBe('redundant')
  await expect(page.getByRole('button', { name: 'Aggiorna' })).toBeHidden()

  paginaVecchia = false
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  await expect(page.getByRole('button', { name: 'Aggiorna' })).toBeVisible()
})

test('la nuova versione aspetta che si chiudano le altre finestre, poi è obbligatoria', async ({ page }) => {
  await apriVersioneUno(page)
  await apriSerie(page, 'alba')
  const popup = page.getByRole('dialog', { name: 'Nuova versione' })
  const altra = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  await expect(altra).toBeVisible()
  versione = 2
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())!.waiting)
  await page.waitForTimeout(300)
  await expect(popup).toBeHidden()
  await altra.getByLabel('Dal volume').press('Escape')
  await expect(altra).toBeHidden()
  await expect(popup).toBeVisible()
  // non si chiude in nessun modo, nemmeno riaprendo l'app
  await expect(popup.getByRole('button')).toHaveText(['Aggiorna'])
  await page.mouse.click(5, 5)
  await page.keyboard.press('Escape')
  await page.goBack()
  await page.waitForTimeout(300)
  await expect(popup).toBeVisible()
  await expect(page.getByText("Alba d'acciaio").first()).toBeAttached()
  await page.reload()
  await expect(popup).toBeVisible()
  await expect(page).toHaveTitle('Libreria')
  await popup.getByRole('button', { name: 'Aggiorna' }).click()
  await expect(page).toHaveTitle('Seconda')
  await expect(popup).toBeHidden()
})

test('avviso, un tocco su Aggiorna e apertura senza rete', async ({ page }) => {
  await apriVersioneUno(page)
  await page.evaluate(() => caches.open('copertine'))

  versione = 2
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  const aggiorna = page.getByRole('dialog', { name: 'Nuova versione' }).getByRole('button', { name: 'Aggiorna' })
  await expect(aggiorna).toBeVisible()
  await expect(page).toHaveTitle('Libreria')
  await aggiorna.click()
  await expect(page).toHaveTitle('Seconda')
  await expect(aggiorna).toBeHidden()
  await expect(schede(page)).toHaveCount(4)
  await expect
    .poll(() => page.evaluate(async () => (await caches.keys()).sort()))
    .toEqual(['copertine', 'libreria-seconda'])

  server.closeAllConnections()
  server.close()
  await page.reload()
  await expect(schede(page)).toHaveCount(4)
})

test('con una versione nuova si sincronizza solo dopo averla installata', async ({ page }) => {
  // GitHub finto dentro la pagina: con il service worker attivo le richieste non passano da quello delle altre prove
  await page.addInitScript(() => {
    localStorage.setItem('chiave', 'chiave_buona')
    const vera = window.fetch
    const richieste: string[] = []
    Object.assign(window, { richieste })
    window.fetch = async (url, o) => {
      if (!String(url).startsWith('https://api.github.com/')) return vera(url, o)
      richieste.push((o?.method || 'GET') + ' ' + String(url).split('/contents/')[1])
      return new Response('{}', { status: o?.method === 'PUT' ? 200 : 404 })
    }
  })
  // solo i dati: le copertine si leggono e basta
  const richieste = async () =>
    (await page.evaluate(() => (window as unknown as { richieste: string[] }).richieste)).filter((r) =>
      r.includes(' dati/'),
    )
  const stato = page.locator('#stato')
  await apriVersioneUno(page)
  await expect(stato).toHaveText('Sincronizzato')
  expect(await richieste()).toContain('PUT dati/manga.json')

  versione = 2
  await page.reload()
  const popup = page.getByRole('dialog', { name: 'Nuova versione' })
  await expect(popup).toBeVisible()
  await expect(stato).toHaveText('In attesa della nuova versione')
  expect(await richieste()).toEqual([])
  await popup.getByRole('button', { name: 'Aggiorna' }).click()
  await expect(page).toHaveTitle('Seconda')
  await expect(stato).toHaveText('Sincronizzato')
  expect(await richieste()).toContain('PUT dati/manga.json')
})

for (const caso of ['non si installa', 'non finisce di scaricarsi'])
  test(`se la versione nuova ${caso} si sincronizza lo stesso`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('chiave', 'chiave_buona')
      const vera = window.fetch
      window.fetch = async (url, o) =>
        String(url).startsWith('https://api.github.com/')
          ? new Response('{}', { status: o?.method === 'PUT' ? 200 : 404 })
          : vera(url, o)
    })
    await apriVersioneUno(page)
    versione = 2
    if (caso === 'non si installa') paginaVecchia = true
    else appesa = true
    await page.reload()
    // aspetta al massimo 8 secondi
    await expect(page.locator('#stato')).toHaveText('Sincronizzato', { timeout: 15_000 })
    await expect(page.getByRole('dialog', { name: 'Nuova versione' })).toBeHidden()
  })
