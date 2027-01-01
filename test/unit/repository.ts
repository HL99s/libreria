// Un repository dei dati inventato, in una cartella temporanea, e i comandi di scripts/salvataggi.ts che lo usano.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { onTestFinished } from 'vitest'

const CHI = ['-c', 'user.name=Prova', '-c', 'user.email=prova@example.com', '-c', 'commit.gpgsign=false']
export const git = (dove: string, a: string[], quando = new Date()) => {
  const data = quando.toISOString()
  const env = { ...process.env, GIT_AUTHOR_DATE: data, GIT_COMMITTER_DATE: data }
  return execFileSync('git', ['-C', dove, ...CHI, ...a], { encoding: 'utf8', env, stdio: 'pipe' }).trim()
}
export const invia = (repo: string, quando?: Date) => {
  git(repo, ['add', '-A'], quando)
  git(repo, ['commit', '-qm', 'x'], quando)
}
export function scrivi(radice: string, file: Record<string, unknown>) {
  for (const [nome, x] of Object.entries(file)) {
    mkdirSync(dirname(join(radice, nome)), { recursive: true })
    writeFileSync(join(radice, nome), typeof x === 'string' ? x : JSON.stringify(x))
  }
}
/** Tolta a prova finita. */
export function cartella() {
  const c = mkdtempSync(join(tmpdir(), 'libreria-prova-'))
  onTestFinished(() => rmSync(c, { recursive: true, force: true }))
  return c
}
/** Sempre con repository e backup finti: senza, il comando userebbe quelli veri. */
export function esegui(a: string[], dati: string, backup: string, input = '') {
  const env = {
    ...process.env,
    LIBRERIA_DATI: dati,
    LIBRERIA_BACKUP: backup,
    GIT_AUTHOR_NAME: 'Prova',
    GIT_AUTHOR_EMAIL: 'prova@example.com',
    GIT_COMMITTER_NAME: 'Prova',
    GIT_COMMITTER_EMAIL: 'prova@example.com',
  }
  return spawnSync(process.execPath, ['scripts/salvataggi.ts', ...a], { encoding: 'utf8', env, input })
}
