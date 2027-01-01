// Pulizia delle foto non più usate su un repository inventato: vedi scripts/pulizia.ts.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, expect, it } from 'vitest'
import { daTogliere } from '../../scripts/pulizia'
import { cartella, esegui, git, invia as inviaIl } from './repository'

const ADESSO = new Date('2027-06-30T12:00:00Z')
let base: string
let repo: string

const giorniFa = (n: number) => new Date(ADESSO.getTime() - n * 86_400_000)
const invia = (giorni: number) => inviaIl(repo, giorniFa(giorni))
const foto = (...nomi: string[]) => {
  for (const n of nomi) writeFileSync(join(repo, 'copertine/manga', n), n)
}
/** Ogni serie con la sua foto; tra parentesi se la serie è eliminata. */
const manga = (...cop: string[]) =>
  writeFileSync(
    join(repo, 'dati/manga.json'),
    JSON.stringify({
      versione: 1,
      serie: Object.fromEntries(
        cop.map((c, i) => [
          's' + i,
          { titolo: 'S' + i, cop: c.replace(/[()]/g, ''), eliminata: c.startsWith('('), t: 1, vol: {} },
        ]),
      ),
    }),
  )

beforeEach(() => {
  base = cartella()
  repo = join(base, 'dati')
  for (const c of ['dati', 'copertine/manga']) mkdirSync(join(repo, c), { recursive: true })
  git(repo, ['init', '-q'])
  foto('a-1.jpg', 'b-1.jpg', 'c-1.jpg', 'd-1.jpg')
  manga('a-1.jpg', 'b-1.jpg', 'c-1.jpg', 'd-1.jpg')
  invia(100)
})

it('toglie le foto cambiate e quelle delle voci eliminate, non quelle in uso', () => {
  foto('a-2.jpg', 'è lei-1.jpg')
  manga('a-2.jpg', '(b-1.jpg)', 'c-1.jpg', 'è lei-1.jpg')
  invia(40)
  expect(daTogliere(repo, ADESSO)).toEqual(['a-1.jpg', 'b-1.jpg', 'd-1.jpg'].map((n) => 'copertine/manga/' + n))
})

it('aspetta 30 giorni da quando una foto non serve più', () => {
  foto('a-2.jpg')
  manga('a-2.jpg', 'b-1.jpg', 'c-1.jpg', 'd-1.jpg')
  invia(29)
  expect(daTogliere(repo, ADESSO)).toEqual([])
  expect(daTogliere(repo, new Date(ADESSO.getTime() + 2 * 86_400_000))).toEqual(['copertine/manga/a-1.jpg'])
})

it('lascia una foto appena inviata, anche se la sua scheda non è ancora arrivata', () => {
  foto('nuova.jpg')
  invia(5)
  expect(daTogliere(repo, ADESSO)).toEqual([])
})

it('con dati illeggibili, mancanti o senza foto usate non toglie nulla', () => {
  writeFileSync(join(repo, 'dati/manga.json'), '{')
  invia(40)
  expect(() => daTogliere(repo, ADESSO)).toThrow()
  manga()
  invia(35)
  expect(() => daTogliere(repo, new Date(ADESSO.getTime() + 50 * 86_400_000))).toThrow('troppe')
  rmSync(join(repo, 'dati/manga.json'))
  writeFileSync(join(repo, 'dati/novel.json'), '{"serie":{}}')
  invia(34)
  expect(() => daTogliere(repo, ADESSO)).toThrow('Manca la collezione')
})

it('senza la cronologia si ferma', () => {
  foto('altra.jpg')
  invia(50)
  const corta = join(base, 'corta')
  execFileSync('git', ['clone', '-q', '--depth', '1', 'file://' + repo, corta], { stdio: 'pipe' })
  expect(() => daTogliere(corta, ADESSO)).toThrow('Manca la cronologia')
})

it('npm run pulisci: toglie solo dopo la conferma, e la foto resta nella cronologia', () => {
  foto('a-2.jpg')
  manga('a-2.jpg', 'b-1.jpg', 'c-1.jpg', 'd-1.jpg')
  // qui conta la data vera, non ADESSO
  invia((ADESSO.getTime() - Date.now()) / 86_400_000 + 40)
  const remoto = join(base, 'remoto.git')
  execFileSync('git', ['clone', '-q', '--bare', repo, remoto])
  const pulisci = (input: string) => esegui(['pulisci'], remoto, join(base, 'backup'), input).stdout
  const foglie = () => git(remoto, ['ls-tree', '-r', '--name-only', 'HEAD', 'copertine/']).split('\n')
  const prima = foglie()

  expect(pulisci('\n')).toMatch(/a-1\.jpg[^]*Non ho cambiato nulla/)
  expect(foglie()).toEqual(prima)
  expect(pulisci('si\n')).toContain('Fatto')
  expect(foglie()).toEqual(prima.filter((f) => f !== 'copertine/manga/a-1.jpg'))
  expect(git(remoto, ['show', 'HEAD^:copertine/manga/a-1.jpg'])).toBe('a-1.jpg')
  expect(pulisci('')).toContain('Nessuna foto da togliere')
}, 60_000)
