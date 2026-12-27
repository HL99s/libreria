import { attive, completa, dividi, haSpeciali, mancanti, novel, possedute } from './serie'
import { norm } from './testi'
import { MAPPE, type Serie, type Voce } from './tipi'

/** Situazione delle serie da mostrare: una scelta sola. */
export const STATI = {
  tutte: { nome: 'Tutte', vale: () => true },
  incomplete: { nome: 'Da completare', vale: (s: Serie) => (s.usciti > 0 || !!s.segui) && mancanti(s).length > 0 },
  complete: { nome: 'Complete', vale: completa },
}
export const TIPI = {
  tutti: { nome: 'Tutti', vale: () => true },
  manga: { nome: 'Manga', vale: (s: Serie) => !novel(s) },
  novel: { nome: 'Novel', vale: novel },
}
/** Queste si possono sommare. */
export const ALTRI_FILTRI = {
  speciali: { nome: 'Solo con edizioni speciali', vale: haSpeciali },
  uno: { nome: 'Solo con un volume', vale: (s: Serie) => possedute(s).length === 1 },
}

export interface Filtri {
  cerca: string
  stato: keyof typeof STATI
  tipo: keyof typeof TIPI
  altri: (keyof typeof ALTRI_FILTRI)[]
}

const ultima = (s: Serie) => Math.max(s.t, ...MAPPE.flatMap((m) => Object.values(s[m] || {}).map((v) => v[1])))
export const ORDINI = {
  titolo: { nome: 'per titolo', confronta: null },
  volumi: {
    nome: 'per numero di volumi',
    confronta: (a: Serie, b: Serie) => possedute(b).length - possedute(a).length,
  },
  recenti: { nome: 'per ultima modifica', confronta: (a: Serie, b: Serie) => ultima(b) - ultima(a) },
  aggiunta: {
    nome: 'per data di aggiunta',
    confronta: (a: Serie, b: Serie) => (b.aggiunta || '').localeCompare(a.aggiunta || ''),
  },
}
export type Ordine = keyof typeof ORDINI

/** Le voci devono arrivare già in ordine di titolo. */
export function ordina(l: Voce[], ordine: Ordine): Voce[] {
  const f = ORDINI[ordine].confronta
  return f ? l.toSorted((a, b) => f(a[1], b[1])) : l
}

export const parole = (t: string) => norm(t).split(/\s+/).filter(Boolean)
const titoli = (s: Serie) => [s.titolo, s.altri || '', s.editore || '']

/** Ogni parola deve trovarsi nei titoli, nell'editore o nelle edizioni, possedute o da comprare. */
export function trovata(s: Serie, p: string[]) {
  const edizioni = [...attive(s.ed), ...attive(s.cerca)].map((k) => dividi(k)[1])
  const t = norm([...titoli(s), ...edizioni].join(' '))
  return p.every((x) => t.includes(x))
}

/** Edizioni che spiegano perché la serie è stata trovata. */
export function trovataPer(s: Serie, p: string[]) {
  const t = norm(titoli(s).join(' '))
  const resto = p.filter((x) => !t.includes(x))
  if (!resto.length) return ''
  const l = attive(s.ed)
    .map(dividi)
    .filter(([, e]) => resto.some((x) => norm(e).includes(x)))
    .map(([n, e]) => (n ? n + ' ' : '') + e)
  return l.slice(0, 3).join(', ') + (l.length > 3 ? '…' : '')
}

export function filtra(l: Voce[], f: Filtri): Voce[] {
  const p = parole(f.cerca)
  const vale = [STATI[f.stato].vale, TIPI[f.tipo].vale, ...f.altri.map((k) => ALTRI_FILTRI[k].vale)]
  return l.filter(([, s]) => vale.every((v) => v(s)) && trovata(s, p))
}
