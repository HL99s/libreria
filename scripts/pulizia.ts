// Quali foto di `libreria-dati` non servono più: le toglie `npm run pulisci`, in salvataggi.ts.
import { execFileSync } from 'node:child_process'

/** Un dispositivo può inviare la foto e, rimasto senza rete, la scheda che la usa solo giorni dopo. */
export const GIORNI = 30

interface Voce {
  cop?: string
  eliminata?: boolean
  eliminato?: boolean
}

/** Le foto usate in un file dei dati. Se non è leggibile lancia un errore: sembrerebbe che non ne usi nessuna. */
export function usate(testo: string): string[] {
  const x: { serie?: Record<string, Voce>; oggetti?: Record<string, Voce> } = JSON.parse(testo)
  const voci = x.serie ?? x.oggetti
  if (!voci) throw new Error('File dei dati senza collezione')
  return Object.values(voci).flatMap((v) => (v.cop && !v.eliminata && !v.eliminato ? [v.cop] : []))
}

/** Le foto da togliere dall'ultimo commit di `repo`. Non cambia nulla. */
export function daTogliere(repo: string, adesso = new Date()): string[] {
  const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1e9 })
  if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') throw new Error('Manca la cronologia')
  const elenco = (comando: string, ...a: string[]) =>
    git(comando, '-z', ...a)
      .split('\0')
      .filter(Boolean)
  const file = (cartella: string) => elenco('ls-tree', '-r', '--name-only', 'HEAD', cartella)
  const nome = (percorso: string) => percorso.split('/').at(-1)!
  const dal = '--since=' + new Date(adesso.getTime() - GIORNI * 86_400_000).toISOString()

  const dati = file('dati/')
  if (!dati.includes('dati/manga.json')) throw new Error('Manca la collezione')
  // tutte le versioni dei dati in vigore in questi giorni: di ogni modifica, il file prima e dopo
  const versioni = new Set(dati.map((f) => 'HEAD:' + f))
  for (const [, prima, dopo] of git(
    'log',
    dal,
    '-m',
    '--raw',
    '--no-abbrev',
    '--no-renames',
    '--format=',
    '--',
    'dati',
  ).matchAll(/^:\d+ \d+ (\w+) (\w+) /gm))
    for (const sha of [prima, dopo]) if (!/^0+$/.test(sha)) versioni.add(sha)
  const tenere = new Set([...versioni].flatMap((v) => usate(git('show', v))))

  const recenti = new Set(elenco('log', dal, '-m', '--name-only', '--no-renames', '--format=', '--', 'copertine'))
  const foto = file('copertine/')
  const via = foto.filter((f) => !tenere.has(nome(f)) && !recenti.has(f))
  if (via.length > foto.length / 2)
    throw new Error(`Sarebbero da togliere ${via.length} foto su ${foto.length}: troppe`)
  return via
}
