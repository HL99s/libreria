// Una serie è una novel se lo dice il titolo. L'interfaccia lo mostra come una scelta, senza cambiare il formato dei dati.
import { novel } from './serie'
import type { Serie } from './tipi'

export type Tipo = 'manga' | 'novel'
const FINALE = /\s*\(novel\)\s*$/i

export const tipoDi = (s: Serie): Tipo => (novel(s) ? 'novel' : 'manga')
/** Il titolo da mostrare. */
export const senzaTipo = (titolo: string) => titolo.replace(FINALE, '')
/** Il titolo da salvare. Se titolo e tipo non cambiano resta scritto com'era in `prima`. */
export function conTipo(titolo: string, tipo: Tipo, prima?: Serie) {
  if (prima && tipoDi(prima) === tipo && senzaTipo(prima.titolo) === titolo) return prima.titolo
  const nome = senzaTipo(titolo)
  return tipo === 'novel' && !/\bnovel\b/i.test(nome) ? nome + ' (novel)' : nome
}
