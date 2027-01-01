// Una copia della cronologia rovinata va riconosciuta prima di eliminare quelle vecchie.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cronologiaBuona } from '../../scripts/backup'
import { cartella, git, invia, scrivi } from './repository'

it('riconosce una cronologia intera, una troncata e una di un altro commit', () => {
  const c = cartella()
  const repo = join(c, 'dati')
  scrivi(repo, { 'dati/manga.json': { versione: 1, serie: {} } })
  git(repo, ['init', '-q'])
  invia(repo)
  const sha = git(repo, ['rev-parse', '--short=10', 'HEAD'])
  const intera = join(c, 'intera.bundle')
  git(repo, ['bundle', 'create', intera, '--all'])
  const troncata = join(c, 'troncata.bundle')
  writeFileSync(troncata, readFileSync(intera).subarray(0, -60))
  // il controllo di Git da solo non se ne accorge
  git(repo, ['bundle', 'verify', troncata])
  expect(cronologiaBuona(intera, sha, join(c, 'p1'))).toBe(true)
  expect(cronologiaBuona(troncata, sha, join(c, 'p2'))).toBe(false)
  expect(cronologiaBuona(intera, '0123456789', join(c, 'p3'))).toBe(false)
}, 30_000)
