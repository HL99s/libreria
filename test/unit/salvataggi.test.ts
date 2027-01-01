// I comandi `copia` e `ripristina`, con un repository dei dati inventato.
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cartella, esegui, git, invia, scrivi } from './repository'

const VUOTA = { versione: 1, serie: {} }

/** Ripristina un file della copia su una collezione vuota. Le risposte mancanti valgono Invio: mostra ed esce. */
function ripristina(copia: Record<string, unknown>, risposte = '\n') {
  const c = cartella()
  const dati = join(c, 'github')
  scrivi(dati, { 'dati/manga.json': VUOTA })
  git(dati, ['init', '-q'])
  invia(dati)
  scrivi(join(c, 'copia'), copia)
  return esegui(['ripristina', join(c, 'copia', Object.keys(copia)[0])], dati, join(c, 'backup'), risposte)
}

it('una copia con la disposizione vecchia dà errore, non sembra uguale', () => {
  const r = ripristina({ 'funko.json': { versione: 1, oggetti: {} } })
  expect(r.stdout).not.toContain('già uguale')
  expect(r.stderr).toContain('non c\'è la cartella "dati"')
  expect(r.status).toBe(1)
}, 30_000)

it('una copia della demo non si ripristina', () => {
  const r = ripristina({ 'dati/manga.json': { ...VUOTA, demo: true } })
  expect(r.stderr).toContain('viene dalla demo')
  expect(r.status).toBe(1)
}, 30_000)

it('una copia con una voce rovinata non si ripristina', () => {
  const a = { titolo: null, conclusa: false, eliminata: false, t: 1, vol: {} }
  const r = ripristina({ 'dati/manga.json': { versione: 1, serie: { a } } }, 'tutto\nsi\n')
  expect(r.stderr).toContain('non contiene una collezione leggibile')
  expect(r.stdout).not.toContain('Cosa cambierebbe')
  expect(r.status).toBe(1)
}, 30_000)

it("una copia con un oggetto eliminato che su GitHub non c'è si ripristina", () => {
  const funko = (nome: string, eliminato: boolean) => ({ tipo: 'funko', nome, eliminato, t: 1 })
  const oggetti = { a: funko('Astronauta', true), b: funko('Bardo', false) }
  const r = ripristina({ 'dati/funko.json': { versione: 1, oggetti } })
  expect(r.stderr).toBe('')
  expect(r.stdout).toContain('1. Bardo (Funko Pop)')
  expect(r.stdout).not.toContain('Astronauta')
  expect(r.stdout).toContain('Non ho cambiato nulla.')
  expect(r.status).toBe(0)
}, 30_000)

it('una copia nuova toglie solo quelle che comprende già', () => {
  const c = cartella()
  const dati = join(c, 'github')
  const backup = join(c, 'backup')
  const salva = (testo: string) => {
    scrivi(dati, { 'dati/manga.json': testo })
    invia(dati)
    return git(dati, ['rev-parse', '--short=10', 'HEAD'])
  }
  const copia = () => {
    const r = esegui(['copia'], dati, backup)
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)
  }
  mkdirSync(dati)
  git(dati, ['init', '-q'])
  const prima = salva('{"versione":1,"serie":{}}')
  copia()
  expect(readdirSync(backup)).toEqual([expect.stringMatching(new RegExp(` ${prima}$`))])

  // una versione sconosciuta e una cartella qualsiasi non si toccano
  const estranee = ['2026-01-01 0123456789', 'Mie cose']
  for (const x of estranee) mkdirSync(join(backup, x))
  const dopo = salva('{"versione":1,"serie":{} }')
  copia()
  const nomi = readdirSync(backup)
  expect(nomi).toHaveLength(3)
  expect(nomi).toEqual(expect.arrayContaining(estranee))
  const nuova = nomi.find((n) => n.endsWith(' ' + dopo))!
  expect(existsSync(join(backup, nuova, 'cronologia.bundle'))).toBe(true)
}, 30_000)

it('confermando si ripristina solo la voce scelta, e le altre collezioni restano', () => {
  const c = cartella()
  const lavoro = join(c, 'lavoro')
  const serie = (titolo: string, t = 1) => ({ titolo, conclusa: false, eliminata: false, t, vol: { 1: [1, t] } })
  const manga = { versione: 1, serie: { a: serie('Alba'), b: serie('Bosco') } }
  const novel = { versione: 1, serie: { c: serie('Cometa (novel)') } }
  const lego = { versione: 1, oggetti: { f: { tipo: 'lego', nome: 'Faro', eliminato: false, t: 1, futuro: 1 } } }
  const buoni = { 'dati/manga.json': manga, 'dati/novel.json': novel, 'dati/lego.json': lego }
  scrivi(join(c, 'copia'), buoni)
  const sbagliati = { a: serie('Sbagliato', 5), b: serie('Bosco nuovo', 5) }
  scrivi(lavoro, { ...buoni, 'dati/manga.json': { versione: 1, serie: sbagliati } })
  git(lavoro, ['init', '-q'])
  invia(lavoro)
  const remoto = join(c, 'remoto.git')
  git(lavoro, ['clone', '-q', '--bare', '.', remoto])
  const r = esegui(['ripristina', join(c, 'copia', 'dati', 'manga.json')], remoto, join(c, 'backup'), '2\nsi\n')
  expect(r.stderr).toBe('')
  const ora = (f: string) => JSON.parse(git(remoto, ['show', `HEAD:dati/${f}.json`]))
  expect(ora('manga').serie).toMatchObject({ a: { titolo: 'Alba' }, b: { titolo: 'Bosco nuovo' } })
  expect(ora('manga').serie.a.t).toBeGreaterThan(5)
  expect(ora('novel')).toEqual(novel)
  expect(ora('lego')).toEqual(lego)
}, 30_000)
