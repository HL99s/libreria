// Ambiente delle prove: una collezione inventata e un GitHub finto. Niente dati veri, il repository è pubblico.
import { readFileSync } from 'node:fs'
import { test as base, expect, type Page } from '@playwright/test'
import type { Dati, Mappa, Serie } from '../src/dominio/tipi'

export { expect }
export const CHIAVE = 'chiave_buona'
const T = 1_700_000_000_000 // stesso istante per tutte: vale come un'importazione

const segna = (...k: (string | number)[]): Mappa => Object.fromEntries(k.map((x) => [x, [1, T]]))
const serie = (x: Partial<Serie>): Serie => ({
  titolo: '',
  conclusa: false,
  segui: false,
  eliminata: false,
  aggiunta: '2024-03-01',
  t: T,
  vol: {},
  ...x,
})

/** 5 serie visibili, 11 volumi diversi, 13 copie di cui 3 speciali, 1 completa, 4 da comprare. */
export const collezione = (): Dati => ({
  versione: 1,
  serie: {
    alba: serie({ titolo: "Alba d'acciaio", editore: 'Editore Uno', cop: 'alba-a.jpg', vol: segna(1, 2, 3, 4) }),
    bosco: serie({
      titolo: 'Bosco',
      editore: 'Editore Due',
      conclusa: true,
      vol: segna(1, 2),
      ed: segna('3|Variant Natale'),
    }),
    cometa: serie({ titolo: 'Cometa (novel)', editore: 'Editore Due', aggiunta: '2020-01-01', vol: segna(1) }),
    drago: serie({ titolo: 'Drago di carta', altri: 'Paper Dragon', segui: true, vol: segna(1, 5) }),
    eco: serie({
      titolo: 'Eco',
      cop: 'eco-a.jpg',
      copOr: true,
      vol: segna(1),
      ed: segna('1|Limited', '1|Variant', '|Box'),
      cerca: segna('2|Regular'),
    }),
    fantasma: serie({ titolo: 'Fantasma', eliminata: true, vol: segna(1) }),
  },
})

const immagine = readFileSync('public/icona-192.png')

export class GitHubFinto {
  dati: Dati | null = collezione()
  /** Contenuto grezzo, al posto di `dati`. */
  grezzo: string | null = null
  copertine: string[] = []
  scaricate = 0
  scritture = 0
  /** Stato con cui rispondere all'invio delle copertine. */
  guastoCopertine = 0
  /** Eseguito una volta sola prima della prossima scrittura: simula un altro dispositivo. */
  primaDiScrivere: (() => void) | null = null
  private sha = 1

  altroDispositivo(f: (d: Dati) => void) {
    f(this.dati!)
    this.sha++
  }

  async collega(page: Page) {
    await page.route('https://api.github.com/**', async (route) => {
      const r = route.request()
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*',
      }
      const rispondi = (status: number, corpo: unknown = {}) => route.fulfill({ status, headers, json: corpo })
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (r.headers().authorization !== 'Bearer ' + CHIAVE) return rispondi(401)
      const percorso = new URL(r.url()).pathname
      if (percorso.includes('/copertine/')) {
        const nome = percorso.split('/').at(-1)!
        if (r.method() === 'PUT') {
          if (this.guastoCopertine) return rispondi(this.guastoCopertine)
          this.copertine.push(nome)
          return rispondi(201)
        }
        this.scaricate++
        return route.fulfill({ headers, contentType: 'image/jpeg', body: immagine })
      }
      if (!percorso.endsWith('/collezione.json')) return rispondi(200)
      if (r.method() === 'PUT') {
        this.primaDiScrivere?.()
        this.primaDiScrivere = null
        const d = r.postDataJSON()
        if (this.dati && d.sha !== String(this.sha)) return rispondi(409)
        this.dati = JSON.parse(Buffer.from(d.content, 'base64').toString())
        this.sha++
        this.scritture++
        return rispondi(200)
      }
      if (!this.dati) return rispondi(404)
      const content = Buffer.from(this.grezzo ?? JSON.stringify(this.dati)).toString('base64')
      return rispondi(200, { sha: String(this.sha), content })
    })
  }
}

/** `github` è già collegato alla pagina; ogni errore JavaScript o blocco della CSP fa fallire la prova. */
export const test = base.extend<{ github: GitHubFinto }>({
  serviceWorkers: 'block', // altrimenti le richieste a GitHub non passerebbero dal finto
  github: [
    async ({ page }, usa) => {
      const errori: string[] = []
      page.on('pageerror', (e) => errori.push(e.message))
      page.on('console', (m) => {
        if (/Content.Security.Policy/i.test(m.text())) errori.push(m.text())
      })
      const g = new GitHubFinto()
      await g.collega(page)
      await usa(g)
      expect(errori, 'errori nella pagina').toEqual([])
    },
    { auto: true },
  ],
})

export async function apri(page: Page) {
  await page.addInitScript((k) => localStorage.setItem('chiave', k), CHIAVE)
  await page.goto('/')
  await sincronizzata(page)
}
export const sincronizzata = (page: Page) =>
  expect(page.locator('#stato')).toHaveText('Sincronizzato', { timeout: 10_000 })
/** Le serie nell'elenco della collezione. */
export const schede = (page: Page) => page.getByRole('list', { name: 'Serie' }).getByRole('listitem')
export const cerca = (page: Page, t: string) => page.getByRole('searchbox').fill(t)
/** Apre una pagina dalla barra; sul telefono alcune sono nel menù "Altro". */
export async function vista(page: Page, nome: string) {
  const barra = page.getByRole('navigation')
  if (page.viewportSize()!.width < 800 && ['Cronologia', 'Impostazioni'].includes(nome)) {
    await barra.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name: nome }).click()
  } else await barra.getByRole('link', { name: nome, exact: true }).click()
}
export const messaggio = (page: Page) => page.getByRole('status').filter({ hasText: 'Annulla' })

/** Apre la pagina di una serie. */
export async function apriSerie(page: Page, titolo: string) {
  await vista(page, 'Collezione')
  await cerca(page, titolo)
  await expect(schede(page)).toHaveCount(1)
  await schede(page).getByRole('link').click()
  await expect(page.getByRole('button', { name: 'Modifica' })).toBeVisible()
}
export async function modificaSerie(page: Page, titolo: string) {
  await apriSerie(page, titolo)
  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog', { name: 'Modifica serie' })
  await expect(f).toBeVisible()
  return f
}
/** Segna un volume qualsiasi, anche oltre l'ultimo. */
export async function aggiungiVolume(page: Page, titolo: string, n: string) {
  await apriSerie(page, titolo)
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await expect(f).toBeVisible()
  await f.getByLabel('Numero del volume').fill(n)
  await f.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(f).toBeHidden()
}
