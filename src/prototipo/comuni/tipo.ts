// Una serie è una novel se lo dice il titolo. L'interfaccia lo mostra come una scelta, senza cambiare il formato dei dati.
import { novel } from '../../dominio/serie'
import type { Serie } from '../../dominio/tipi'

export type Tipo = 'manga' | 'novel'
const SUFFISSO = /\s*\(novel\)\s*$/i

export const tipoDi = (s: Serie): Tipo => (novel(s) ? 'novel' : 'manga')
export const senzaTipo = (titolo: string) => titolo.replace(SUFFISSO, '')
export const conTipo = (titolo: string, tipo: Tipo) => senzaTipo(titolo) + (tipo === 'novel' ? ' (novel)' : '')
