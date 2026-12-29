// Il comando `ripristina`, con un repository dei dati inventato.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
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

  const r = spawnSync(process.execPath, ['script/salvataggi.ts', 'ripristina', join(copia, 'funko.json')], {
    encoding: 'utf8',
    env: { ...process.env, LIBRERIA_DATI: dati },
  })
  expect(r.stdout).not.toContain('già uguale')
  expect(r.stderr).toContain('non c\'è la cartella "dati"')
  expect(r.status).toBe(1)
})
