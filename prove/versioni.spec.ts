// Passaggio da una versione pubblicata alla successiva e apertura senza rete, con il service worker vero.
import { createServer, type Server } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { collezione, expect, schede, test } from './base'

const TIPI: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
}
let server: Server
let indirizzo: string
let versione: number

test.use({ serviceWorkers: 'allow' })
test.beforeEach(async () => {
  versione = 1
  server = createServer((r, w) => {
    const nome = new URL(r.url!, 'http://x').pathname.slice(1) || 'index.html'
    const file = join('dist', nome)
    if (!existsSync(file)) return w.writeHead(404).end()
    let corpo: string | Buffer = readFileSync(file)
    // la versione successiva ha un'impronta diversa e si riconosce dal titolo
    if (versione > 1 && nome === 'sw.js') corpo = corpo.toString().replace(/VERSIONE = "\w+"/, 'VERSIONE = "seconda"')
    if (versione > 1 && nome === 'index.html') corpo = corpo.toString().replace('<title>Libreria', '<title>Seconda')
    w.writeHead(200, { 'content-type': TIPI[extname(nome)] }).end(corpo)
  })
  await new Promise<void>((f) => server.listen(0, '127.0.0.1', f))
  indirizzo = `http://127.0.0.1:${(server.address() as { port: number }).port}/`
})
test.afterEach(() => {
  server.closeAllConnections()
  server.close()
})

test('avviso, un tocco su Aggiorna e apertura senza rete', async ({ page }) => {
  await page.addInitScript((d) => {
    localStorage.setItem('soloQui', '1')
    if (!localStorage.getItem('manga')) localStorage.setItem('manga', d)
  }, JSON.stringify(collezione()))
  await page.goto(indirizzo)
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await page.evaluate(() => caches.open('copertine'))

  versione = 2
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  const aggiorna = page.getByRole('button', { name: 'Aggiorna' })
  await expect(aggiorna).toBeVisible()
  await expect(page).toHaveTitle('Libreria')
  await aggiorna.click()
  await expect(page).toHaveTitle('Seconda')
  await expect(aggiorna).toBeHidden()
  await expect(schede(page)).toHaveCount(5)
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).sort())).toEqual(['copertine', 'libreria-seconda'])

  server.closeAllConnections()
  server.close()
  await page.reload()
  await expect(schede(page)).toHaveCount(5)
})
