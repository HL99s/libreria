// Ambiente delle prove: una collezione inventata e un GitHub finto. Niente dati veri, il repository è pubblico.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'
import { COLLEZIONI, NOMI_COLLEZIONI, parte } from '../../src/domain/collezioni'
import { fileDati } from '../../src/domain/esportazione'
import type { Dati, Mappa, Oggetto, Serie } from '../../src/domain/tipi'
import { unisci } from '../../src/domain/unione'
import { zip } from '../../src/domain/zip'
import { telefono } from './misure'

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

const oggetto = (x: Partial<Oggetto> & Pick<Oggetto, 'tipo' | 'nome'>): Oggetto => ({ eliminato: false, t: T, ...x })
/** 3 Funko, di cui uno da comprare, e 2 set. */
export const oggetti = (): Record<string, Oggetto> => ({
  astro: oggetto({ tipo: 'funko', nome: 'Astronauta', numero: '12', gruppo: 'Spazio', edizione: 'Chase' }),
  bardo: oggetto({ tipo: 'funko', nome: 'Bardo', numero: '105', gruppo: 'Fiabe', aggiunta: '2027-02-09' }),
  cuoco: oggetto({ tipo: 'funko', nome: 'Cuoco', numero: '7', gruppo: 'Fiabe', cercato: true }),
  faro: oggetto({ tipo: 'lego', nome: 'Faro', numero: '10001', gruppo: 'Mare', pezzi: 1200 }),
  gru: oggetto({ tipo: 'lego', nome: 'Gru', numero: '20002', pezzi: 300, aggiunta: '2027-02-01' }),
})

/** 4 manga e una light novel; in tutto 11 volumi diversi, 13 copie di cui 3 speciali, 1 completa, 4 da comprare. */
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
/** Un file come quelli di "Esporta la collezione", con le foto indicate. */
export const copia = (d: Dati = { ...collezione(), oggetti: oggetti() }, nomi = ['alba-a.jpg', 'eco-a.jpg']) => ({
  name: 'libreria-2026-12-31.zip',
  mimeType: 'application/zip',
  buffer: Buffer.concat(
    zip(
      [
        ...fileDati(d).map(([n, t]): [string, Uint8Array<ArrayBuffer>] => [n, new TextEncoder().encode(t)]),
        ...nomi.map((n): [string, Uint8Array<ArrayBuffer>] => ['copertine/manga/' + n, new Uint8Array(immagine)]),
      ],
      new Date(2026, 11, 31),
    ),
  ),
})

export class GitHubFinto {
  /** I file di `libreria-dati`, per nome. */
  file: Record<string, { testo: string; sha: number }> = {}
  /** Quelle inviate, con la cartella della collezione. */
  copertine: string[] = []
  /** Tutte le richieste arrivate, anche quelle rifiutate. */
  richieste = 0
  scaricate = 0
  scritture = 0
  /** Con cosa rispondere a tutto: uno stato, o `rete` per una connessione assente. */
  guasto: 'rete' | number = 0
  /** Stato con cui rispondere all'invio delle copertine. */
  guastoCopertine = 0
  /** Eseguito una volta sola prima della prossima scrittura: simula un altro dispositivo. */
  primaDiScrivere: (() => void) | null = null
  private sha = 0

  constructor() {
    this.dati = collezione()
  }
  scrivi(nome: string, contenuto: unknown) {
    const testo = typeof contenuto === 'string' ? contenuto : JSON.stringify(contenuto)
    if (this.file[nome]?.testo !== testo) this.file[nome] = { testo, sha: ++this.sha }
  }
  /** Tutte le collezioni insieme; scrivendole, ognuna va nel suo file. */
  get dati(): Dati {
    return Object.values(this.file).reduce<Dati>((d, f) => unisci(d, JSON.parse(f.testo)), { versione: 1, serie: {} })
  }
  set dati(d: Dati) {
    this.file = {}
    for (const c of NOMI_COLLEZIONI) {
      const p = parte(d, c)
      if (c === 'manga' || Object.keys(p.serie || p.oggetti!).length) this.scrivi(COLLEZIONI[c].file, p)
    }
  }
  altroDispositivo(f: (d: Dati) => void) {
    const d = this.dati
    f(d)
    this.dati = d
  }
  /** Una modifica da un altro dispositivo, che la pagina riceve subito. */
  async arriva(page: Page, f: (d: Dati) => void) {
    this.altroDispositivo(f)
    await page.evaluate(() => dispatchEvent(new Event('online')))
    await sincronizzata(page)
  }

  /** A tutte le pagine, anche quelle aperte dopo: nessuna deve raggiungere il GitHub vero. */
  async collega(contesto: BrowserContext) {
    await contesto.route('https://api.github.com/**', async (route) => {
      this.richieste++
      const r = route.request()
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*',
      }
      const rispondi = (status: number, corpo: unknown = {}) => route.fulfill({ status, headers, json: corpo })
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (this.guasto === 'rete') return route.abort()
      if (this.guasto) return rispondi(this.guasto)
      if (r.headers().authorization !== 'Bearer ' + CHIAVE) return rispondi(401)
      const percorso = new URL(r.url()).pathname
      if (percorso.includes('/copertine/')) {
        const nome = percorso.split('/copertine/')[1]
        if (r.method() === 'PUT') {
          if (this.guastoCopertine) return rispondi(this.guastoCopertine)
          this.copertine.push(nome)
          return rispondi(201)
        }
        if (!/^(manga|novel|funko|lego)\/[^/]+$/.test(nome)) return rispondi(404)
        this.scaricate++
        return route.fulfill({ headers, contentType: 'image/jpeg', body: immagine })
      }
      const nome = percorso.split('/contents/')[1]
      if (!nome) return rispondi(200)
      if (r.method() === 'PUT') {
        this.primaDiScrivere?.()
        this.primaDiScrivere = null
        const d = r.postDataJSON()
        if (d.sha !== (this.file[nome] && String(this.file[nome].sha))) return rispondi(409)
        this.scrivi(nome, Buffer.from(d.content, 'base64').toString())
        this.scritture++
        return rispondi(200)
      }
      const f = this.file[nome]
      if (!f) return rispondi(404)
      return rispondi(200, { sha: String(f.sha), content: Buffer.from(f.testo).toString('base64') })
    })
  }
}

/**
 * Le prove cliccano molto più in fretta di una persona, e l'app scambierebbe due clic vicini per un doppio tocco. Qui
 * ogni clic risulta un secondo dopo quello prima.
 */
function distanzia() {
  let clic = 0
  addEventListener(
    'click',
    (e) => {
      if ('tempiVeri' in window) return
      Object.defineProperty(e, 'timeStamp', { value: e.timeStamp + ++clic * 1000 })
    },
    true,
  )
}
/** Per le prove sul doppio tocco: da qui in poi i clic tengono il loro momento. Vale fino alla ricarica. */
export const tempiVeri = (page: Page) => page.evaluate(() => void Object.assign(window, { tempiVeri: true }))

/** `github` è già collegato a tutte le pagine; ogni errore JavaScript o blocco della CSP fa fallire la prova. */
export const test = base.extend<{ github: GitHubFinto }>({
  serviceWorkers: 'block', // altrimenti le richieste a GitHub non passerebbero dal finto
  github: [
    async ({ page, context }, usa) => {
      const errori: string[] = []
      page.on('pageerror', (e) => errori.push(e.message))
      page.on('console', (m) => {
        if (/Content.Security.Policy/i.test(m.text())) errori.push(m.text())
      })
      await context.addInitScript(distanzia)
      const g = new GitHubFinto()
      await g.collega(context)
      await usa(g)
      expect(errori, 'errori nella pagina').toEqual([])
    },
    { auto: true },
  ],
})

// Con un profilo normale: nelle finestre private, usate dalle altre prove, WebKit svuota la cache a ogni ricarica.
export const testConProfilo = test.extend({
  context: async ({ playwright, browserName, channel, baseURL, locale, viewport }, usa) => {
    // cartella dal percorso corto: su Windows, con uno lungo, Chrome non riesce a scrivere la cache
    const profilo = mkdtempSync(join(tmpdir(), 'libreria-'))
    const c = await playwright[browserName].launchPersistentContext(profilo, {
      channel,
      baseURL,
      locale,
      viewport,
      serviceWorkers: 'block',
    })
    await usa(c)
    await c.close()
    rmSync(profilo, { recursive: true, force: true, maxRetries: 5 })
  },
})

export async function apri(page: Page) {
  await page.addInitScript((k) => localStorage.setItem('chiave', k), CHIAVE)
  await page.goto('/')
  await sincronizzata(page)
}
export const sincronizzata = (page: Page) =>
  expect(page.locator('#stato')).toHaveText('Sincronizzato', { timeout: 10_000 })
/**
 * Di quanto la pagina esce di lato. Non si confronta con `innerWidth`: sul telefono si allarga insieme al contenuto, e la
 * differenza sarebbe sempre zero.
 */
export const fuoriDiLato = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
/** Le serie nell'elenco della collezione. */
export const schede = (page: Page) => page.getByRole('list', { name: 'Serie' }).getByRole('listitem')
export const cerca = (page: Page, t: string) => page.getByRole('searchbox').fill(t)
/** Apre una pagina dalla barra; sul telefono alcune sono nel menù "Altro". */
export async function vista(page: Page, nome: string) {
  const barra = page.getByRole('navigation')
  if (telefono(page) && ['Cronologia', 'Impostazioni'].includes(nome)) {
    await barra.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name: nome }).click()
  } else await barra.getByRole('link', { name: nome, exact: true }).click()
}
export const messaggio = (page: Page) => page.getByRole('status').filter({ hasText: 'Annulla' })

/** Passa a una delle quattro collezioni. */
export async function collezioneAperta(page: Page, nome: string) {
  await vista(page, 'Collezione')
  await page.getByRole('radiogroup', { name: 'Quale collezione' }).getByText(nome, { exact: true }).click()
  await expect(page.getByRole('radio', { name: nome, exact: true })).toBeChecked()
}

/** Apre la pagina di una serie. */
export async function apriSerie(page: Page, titolo: string, collezione = 'Manga') {
  await collezioneAperta(page, collezione)
  await cerca(page, titolo)
  await expect(schede(page)).toHaveCount(1)
  await schede(page).getByRole('link').click()
  await expect(page.getByRole('button', { name: 'Modifica' })).toBeVisible()
}
export async function modificaSerie(page: Page, titolo: string, collezione?: string) {
  await apriSerie(page, titolo, collezione)
  await page.getByRole('button', { name: 'Modifica' }).click()
  const f = page.getByRole('dialog', { name: 'Modifica serie' })
  await expect(f).toBeVisible()
  return f
}
/** Dalla pagina di una serie, un Funko o un set. */
export async function elimina(page: Page) {
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Elimina / })
    .click()
  await page
    .getByRole('dialog', { name: /^Eliminare / })
    .getByRole('button', { name: 'Elimina', exact: true })
    .click()
}
/** Segna un volume qualsiasi, anche oltre l'ultimo. */
export async function aggiungiVolume(page: Page, titolo: string, n: string) {
  await apriSerie(page, titolo)
  await page.getByRole('button', { name: 'Aggiungi un volume' }).click()
  const f = page.getByRole('dialog', { name: 'Aggiungi alla serie' })
  await expect(f).toBeVisible()
  await f.getByLabel('Dal volume').fill(n)
  await f.getByRole('button', { name: 'Aggiungi alla collezione' }).click()
  await expect(f).toBeHidden()
}
