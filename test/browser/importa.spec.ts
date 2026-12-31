import type { Page } from '@playwright/test'
import type { Dati } from '../../src/domain/tipi'
import { apri, CHIAVE, collezione, copia, expect, messaggio, schede, test, vista } from './base'

async function senzaGitHub(page: Page, d?: Dati) {
  await page.addInitScript((x) => {
    if (sessionStorage.pronta) return
    sessionStorage.pronta = '1'
    localStorage.setItem('soloQui', '1')
    if (x) localStorage.setItem('manga', JSON.stringify(x))
  }, d)
  await page.goto('/')
}
async function scegli(page: Page, file: ReturnType<typeof copia>) {
  await page.getByRole('button', { name: 'Importa una copia' }).click()
  const f = page.getByRole('dialog', { name: 'Importa una copia' })
  await f.locator('input[type=file]').setInputFiles(file)
  return f
}
const solo = (): Dati => {
  const { alba, bosco } = collezione().serie
  return {
    versione: 1,
    serie: {
      alba: { ...alba, titolo: 'Sbagliato', t: alba.t + 5, vol: { ...alba.vol, 9: [1, alba.t + 5] } },
      nuova: { ...bosco, titolo: 'Nuova' },
    },
  }
}

test('dalla collezione vuota si riprende tutto, foto comprese', async ({ page, github }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Importa una copia' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Continua senza GitHub' }).click()
  const f = await scegli(page, copia())
  await expect(f.getByRole('status')).toContainText('Nel file: 5 serie, 3 Funko Pop e 2 set LEGO, con 2 foto.')
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(schede(page)).toHaveCount(4)
  await expect(schede(page).locator('img')).toHaveCount(2)
  await expect(messaggio(page)).toContainText('Collezione importata')
  await page.reload()
  await expect(schede(page)).toHaveCount(4)
  // che restino anche le foto lo controlla copia-copertine.spec.ts
  expect(github.scaricate + github.scritture).toBe(0)
})

test('su una collezione già presente dice cosa si perde, e si può annullare', async ({ page, context, github }) => {
  await senzaGitHub(page, solo())
  const altra = await context.newPage()
  await github.collega(altra)
  await altra.goto('/')
  await expect(schede(altra)).toHaveCount(2)
  await vista(page, 'Impostazioni')
  const f = await scegli(page, copia())
  await expect(f.getByRole('status')).toContainText('lo perdi: 1 serie.')
  await expect(f.getByRole('status')).toContainText("tornano com'erano: 1, con 1 volume in meno")
  // la copia di quella di adesso si fa da qui, e poi si torna alla stessa finestra
  await f.getByRole('button', { name: 'Esporta prima quella di adesso' }).click()
  await expect(page.getByRole('dialog', { name: 'Esporta la collezione' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Esporta la collezione' })).toBeHidden()
  await f.getByRole('button', { name: 'Sostituisci' }).click()
  await expect(f).toBeHidden()
  // anche nell'altra scheda, che non rimette ciò che c'era
  await expect(schede(altra)).toHaveCount(4)
  await expect(schede(altra).filter({ hasText: 'Sbagliato' })).toHaveCount(0)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await vista(page, 'Collezione')
  for (const p of [page, altra]) {
    await expect(schede(p)).toHaveCount(2)
    await expect(schede(p).filter({ hasText: 'Sbagliato' })).toHaveCount(1)
  }
})

test('la collezione vuota propone di importare solo se lo sono tutte, e senza GitHub', async ({ page, github }) => {
  const importa = page.getByRole('button', { name: 'Importa una copia' })
  const vuota = page.getByText('Questa collezione è vuota.')
  await senzaGitHub(page, solo())
  await page.getByText('LEGO', { exact: true }).click()
  await expect(vuota).toBeVisible()
  await expect(importa).toHaveCount(0)
  await page.evaluate(() => localStorage.removeItem('manga'))
  await page.reload()
  await expect(vuota).toBeVisible()
  await expect(importa).toBeVisible()
  github.dati = { versione: 1, serie: {} }
  await apri(page)
  await expect(vuota).toBeVisible()
  await expect(importa).toHaveCount(0)
})

test('annullando, durante o dopo, la collezione resta vuota', async ({ page }) => {
  await senzaGitHub(page)
  // la prima foto resta in attesa, come con tante foto su un telefono
  await page.evaluate(() => {
    const vero = Cache.prototype.put
    const via = new Promise((f) => addEventListener('via', f))
    Cache.prototype.put = async function (...x) {
      await via
      await vero.apply(this, x)
      document.body.dataset.foto = String(+(document.body.dataset.foto || 0) + 1)
    }
  })
  const f = await scegli(page, copia())
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  await f.getByRole('button', { name: 'Annulla' }).click()
  await expect(f).toHaveCount(0)
  await page.evaluate(() => dispatchEvent(new Event('via')))
  // la seconda foto non si salva e la prima si toglie
  await expect
    .poll(() =>
      page.evaluate(async () => [
        document.body.dataset.foto,
        (await (await caches.open('copertine')).keys()).length,
        localStorage.getItem('manga'),
      ]),
    )
    .toEqual(['1', 0, null])

  await scegli(page, copia())
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(schede(page)).toHaveCount(4)
  await messaggio(page).getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: 'Importa una copia' })).toBeVisible()
})

// letto il file compaiono altri pulsanti, e "Sostituisci" arriva dove c'era "Annulla"
test('mentre legge il file "Annulla" non si può premere', async ({ page }) => {
  await senzaGitHub(page, solo())
  await vista(page, 'Impostazioni')
  await page.evaluate(() => {
    const vero = Blob.prototype.arrayBuffer
    Blob.prototype.arrayBuffer = async function () {
      await new Promise((f) => addEventListener('via', f))
      return vero.call(this)
    }
  })
  const f = await scegli(page, copia())
  const annulla = f.getByRole('button', { name: 'Annulla' })
  await expect(annulla).toBeDisabled()
  await page.evaluate(() => dispatchEvent(new Event('via')))
  await expect(f.getByRole('button', { name: 'Sostituisci' })).toBeVisible()
  await expect(annulla).toBeEnabled()
})

test('un file sbagliato o troppo per la memoria non cambia nulla', async ({ page }) => {
  await senzaGitHub(page, solo())
  await vista(page, 'Impostazioni')
  const f = await scegli(page, { ...copia(), buffer: Buffer.from('non è uno zip') })
  await expect(f.getByRole('status')).toContainText('non è un .zip')
  await expect(f.getByRole('button', { name: 'Sostituisci' })).toHaveCount(0)
  const prima = await page.evaluate(() => localStorage.getItem('manga'))
  // le serie si scrivono, gli oggetti no
  await page.evaluate(() => {
    const vero = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === 'oggetti') throw new DOMException('piena', 'QuotaExceededError')
      vero.call(this, k, v)
    }
  })
  await f.locator('input[type=file]').setInputFiles(copia())
  await f.getByRole('button', { name: 'Sostituisci' }).click()
  await expect(f.getByRole('status')).toContainText('Non è cambiato nulla')
  expect(await page.evaluate(() => localStorage.getItem('manga'))).toBe(prima)
  expect(await page.evaluate(async () => (await (await caches.open('copertine')).keys()).length)).toBe(0)
})

test('con GitHub non si importa, nemmeno se la chiave arriva a finestra aperta', async ({ page, github }) => {
  await senzaGitHub(page)
  await vista(page, 'Impostazioni')
  const f = await scegli(page, copia())
  await expect(f.getByRole('button', { name: 'Importa', exact: true })).toBeVisible()
  await page.evaluate((k) => localStorage.setItem('chiave', k), CHIAVE)
  await f.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(f.getByRole('status')).toContainText('Non è cambiato nulla')
  expect(await page.evaluate(() => localStorage.getItem('manga'))).toBeNull()

  await apri(page)
  await vista(page, 'Impostazioni')
  await expect(page.getByRole('button', { name: 'Esporta la collezione' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Importa una copia' })).toHaveCount(0)
  expect(github.scritture).toBe(0)
})
