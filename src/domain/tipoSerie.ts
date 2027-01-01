// Una serie è una novel se il titolo finisce con "(novel)". Lo decide la collezione da cui si aggiunge e non cambia più.
import type { Serie } from './tipi'

export const TIPI = ['manga', 'novel'] as const
export type Tipo = (typeof TIPI)[number]
const FINALE = /\s*\(novel\)\s*$/i

export const tipoDi = (s: Serie): Tipo => (FINALE.test(s.titolo) ? 'novel' : 'manga')
/** Il titolo da mostrare. */
export const senzaTipo = (titolo: string) => titolo.replace(FINALE, '')
/** Il titolo da salvare. Se titolo e tipo non cambiano resta scritto com'era in `prima`. */
export function conTipo(titolo: string, tipo: Tipo, prima?: Serie) {
  if (prima && tipoDi(prima) === tipo && senzaTipo(prima.titolo) === titolo) return prima.titolo
  const nome = senzaTipo(titolo)
  return tipo === 'novel' ? nome + ' (novel)' : nome
}
