import { attive, completa, copie, daComprare, dividi, haSpeciali, seguita } from './serie'
import { norm } from './testi'
import { MAPPE, type Serie, type Voce } from './tipi'

/** Situazione delle serie da mostrare: una scelta sola. */
export const STATI = {
  tutte: { nome: 'Tutte', vale: () => true },
  seguite: { nome: 'Da finire', vale: seguita },
  complete: { nome: 'Complete', vale: completa },
}
/** Queste si possono sommare. `breve` è per la riga dei filtri attivi, che non va a capo. */
export const ALTRI_FILTRI = {
  speciali: { nome: 'Solo con edizioni speciali', breve: 'Edizioni speciali', vale: haSpeciali },
  uno: { nome: 'Solo con un volume', breve: 'Un volume', vale: (s: Serie) => copie(s) === 1 },
}

export interface Filtri {
  cerca: string
  stato: keyof typeof STATI
  altri: (keyof typeof ALTRI_FILTRI)[]
  /** Vuoti = tutti. */
  genere: string
  target: string
}

const ultima = (s: Serie) => Math.max(s.t, ...MAPPE.flatMap((m) => Object.values(s[m] || {}).map((v) => v[1])))
export const ORDINI = {
  titolo: { nome: 'Per titolo', confronta: null },
  volumi: {
    nome: 'Per numero di volumi',
    confronta: (a: Serie, b: Serie) => copie(b) - copie(a),
  },
  recenti: { nome: 'Per ultima modifica', confronta: (a: Serie, b: Serie) => ultima(b) - ultima(a) },
  aggiunta: {
    nome: 'Per data di aggiunta',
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
const scheda = (s: Serie) => [s.titolo, s.altri || '', s.editore || '', s.target || '', ...(s.generi || [])]

/** Ogni parola deve trovarsi nei titoli, nell'editore, nel target, nei generi o nelle edizioni, possedute o da comprare. */
export function trovata(s: Serie, p: string[]) {
  const edizioni = [...attive(s.ed), ...attive(s.cerca)].map((k) => dividi(k)[1])
  const t = norm([...scheda(s), ...edizioni].join(' '))
  return p.every((x) => t.includes(x))
}

/** Edizioni che spiegano perché la serie è stata trovata, divise tra possedute e da comprare. */
export function trovataPer(s: Serie, p: string[]) {
  const t = norm(scheda(s).join(' '))
  const resto = p.filter((x) => !t.includes(x))
  const scrivi = (voci: [number | string, string][]) => {
    const l = voci.filter(([, e]) => resto.some((x) => norm(e).includes(x))).map(([n, e]) => (n ? n + ' ' : '') + e)
    return l.slice(0, 3).join(', ') + (l.length > 3 ? '…' : '')
  }
  return { ho: scrivi(attive(s.ed).map(dividi)), voglio: scrivi(daComprare(s)) }
}

export function filtra(l: Voce[], f: Filtri): Voce[] {
  const p = parole(f.cerca)
  const vale = [
    STATI[f.stato].vale,
    ...f.altri.map((k) => ALTRI_FILTRI[k].vale),
    (s: Serie) => !f.genere || !!s.generi?.includes(f.genere),
    (s: Serie) => !f.target || s.target === f.target,
  ]
  return l.filter(([, s]) => vale.every((v) => v(s)) && trovata(s, p))
}
