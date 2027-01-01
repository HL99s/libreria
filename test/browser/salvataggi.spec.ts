// I comandi `copia` e `ripristina`, con un repository dei dati inventato.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

test('una copia con la disposizione vecchia dà errore, non sembra uguale', () => {
  const info = test.info()
  test.skip(info.project.name !== 'pc', 'non usa il browser')
  const dati = info.outputPath('github')
  const copia = info.outputPath('copia')
  mkdirSync(join(dati, 'dati'), { recursive: true })
  mkdirSync(copia, { recursive: true })
  writeFileSync(join(dati, 'dati', 'manga.json'), '{"versione":1,"serie":{}}')
  writeFileSync(join(copia, 'funko.json'), '{"versione":1,"oggetti":{}}')
  const git = (...a: string[]) => execFileSync('git', ['-C', dati, ...a])
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=prova', '-c', 'user.email=prova@example.com', 'commit', '-qm', 'Prova')

  const r = spawnSync(process.execPath, ['scripts/salvataggi.ts', 'ripristina', join(copia, 'funko.json')], {
    encoding: 'utf8',
    env: { ...process.env, LIBRERIA_DATI: dati },
  })
  expect(r.stdout).not.toContain('già uguale')
  expect(r.stderr).toContain('non c\'è la cartella "dati"')
  expect(r.status).toBe(1)
})

test('una copia della demo non si ripristina', () => {
  const info = test.info()
  test.skip(info.project.name !== 'pc', 'non usa il browser')
  const dati = info.outputPath('github')
  const copia = info.outputPath('copia')
  for (const c of [dati, copia]) mkdirSync(join(c, 'dati'), { recursive: true })
  writeFileSync(join(dati, 'dati', 'manga.json'), '{"versione":1,"serie":{}}')
  writeFileSync(join(copia, 'dati', 'manga.json'), '{"versione":1,"serie":{},"demo":true}')
  const git = (...a: string[]) => execFileSync('git', ['-C', dati, ...a])
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=prova', '-c', 'user.email=prova@example.com', 'commit', '-qm', 'Prova')

  const r = spawnSync(process.execPath, ['scripts/salvataggi.ts', 'ripristina', join(copia, 'dati', 'manga.json')], {
    encoding: 'utf8',
    env: { ...process.env, LIBRERIA_DATI: dati },
  })
  expect(r.stderr).toContain('viene dalla demo')
  expect(r.status).toBe(1)
})

test("una copia con un oggetto eliminato che su GitHub non c'è si ripristina", () => {
  const info = test.info()
  test.skip(info.project.name !== 'pc', 'non usa il browser')
  const dati = info.outputPath('github')
  const copia = info.outputPath('copia')
  for (const c of [dati, copia]) mkdirSync(join(c, 'dati'), { recursive: true })
  const funko = (nome: string, eliminato: boolean) => ({ tipo: 'funko', nome, eliminato, t: 1 })
  writeFileSync(join(dati, 'dati', 'manga.json'), '{"versione":1,"serie":{}}')
  writeFileSync(
    join(copia, 'dati', 'funko.json'),
    JSON.stringify({ versione: 1, oggetti: { a: funko('Astronauta', true), b: funko('Bardo', false) } }),
  )
  const git = (...a: string[]) => execFileSync('git', ['-C', dati, ...a])
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=prova', '-c', 'user.email=prova@example.com', 'commit', '-qm', 'Prova')

  const r = spawnSync(process.execPath, ['scripts/salvataggi.ts', 'ripristina', join(copia, 'dati', 'funko.json')], {
    encoding: 'utf8',
    env: { ...process.env, LIBRERIA_DATI: dati },
    input: '\n', // mostra cosa cambierebbe ed esce
  })
  expect(r.stderr).toBe('')
  expect(r.stdout).toContain('1. Bardo (Funko Pop)')
  expect(r.stdout).not.toContain('Astronauta')
  expect(r.stdout).toContain('Non ho cambiato nulla.')
  expect(r.status).toBe(0)
})

test('una copia nuova toglie solo quelle che comprende già', () => {
  const info = test.info()
  test.skip(info.project.name !== 'pc', 'non usa il browser')
  const dati = info.outputPath('github')
  const backup = info.outputPath('backup')
  mkdirSync(join(dati, 'dati'), { recursive: true })
  const git = (...a: string[]) => execFileSync('git', ['-C', dati, ...a], { encoding: 'utf8' }).trim()
  const salva = (testo: string) => {
    writeFileSync(join(dati, 'dati', 'manga.json'), testo)
    git('add', '.')
    git('-c', 'user.name=prova', '-c', 'user.email=prova@example.com', 'commit', '-qm', 'Prova')
    return git('rev-parse', '--short=10', 'HEAD')
  }
  const copia = () => {
    const r = spawnSync(process.execPath, ['scripts/salvataggi.ts', 'copia'], {
      encoding: 'utf8',
      env: { ...process.env, LIBRERIA_DATI: dati, LIBRERIA_BACKUP: backup },
    })
    expect(r.stderr).toBe('')
    expect(r.status).toBe(0)
  }
  git('init', '-q')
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
})
