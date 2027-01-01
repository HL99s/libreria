import { elencoOggetti, posseduto } from './oggetti'
import { attive, completa, copie, daComprare, dividi, elenco, extraContati, possedute } from './serie'
import { daElenco, norm } from './testi'
import { senzaTipo } from './tipoSerie'
import type { Dati, Oggetto, Serie, Voce } from './tipi'

const ALTRE = 'Altre'
const EXTRA = 'Extra'
const GRUPPI: [string, RegExp][] = [
  ['Variant', /^variant/],
  ['Limited', /^limited/],
  ['Deluxe', /^deluxe/],
  ['Box', /^(box|cofanetto)/],
  ['Cut price', /^cut price/],
]
export type Riga = [string, number]

const perValore = (a: Riga, b: Riga) => b[1] - a[1]
/** A parità di numero in ordine alfabetico, non in quello in cui si incontrano. */
const perNome = (a: Riga, b: Riga) => perValore(a, b) || a[0].localeCompare(b[0], 'it')
function conta(nomi: string[]): Riga[] {
  const m = new Map<string, number>()
  for (const n of nomi) m.set(n, (m.get(n) || 0) + 1)
  return [...m]
}

/** "2 serie, 1 Funko Pop e 3 set LEGO"; vuoto se non c'è nulla. Comprende ciò che è da comprare. */
export function inBreve(d: Dati): string {
  const parti = [
    [elenco(d).length, 'serie'],
    [elencoOggetti(d, 'funko').length, 'Funko Pop'],
    [elencoOggetti(d, 'lego').length, 'set LEGO'],
  ]
    .filter(([n]) => n)
    .map((x) => x.join(' '))
  return new Intl.ListFormat('it').format(parti)
}

/** Le serie di una collezione, contate in vari modi. */
export function riepilogo(voci: Voce[]) {
  const l = voci.map(([, s]) => s)
  const somma = (f: (s: Serie) => number) => l.reduce((a, s) => a + f(s), 0)
  const speciali = l
    .flatMap((s) => attive(s.ed).map(dividi))
    .filter(([n]) => n)
    .map(([, e]) => GRUPPI.find(([, x]) => x.test(norm(e)))?.[0] || ALTRE)
  const ordineGruppi = [...GRUPPI.map(([g]) => g), EXTRA, ALTRE]
  return {
    serie: l.length,
    volumi: somma((s) => possedute(s).length),
    complete: l.filter(completa).length,
    comprare: somma((s) => daComprare(s).length),
    /** Le copie che non sono regular. */
    edizioni: [...conta(speciali), [EXTRA, somma((s) => extraContati(s).length)] as Riga]
      .filter((x) => x[1])
      .sort((a, b) => ordineGruppi.indexOf(a[0]) - ordineGruppi.indexOf(b[0]))
      .sort((a, b) => +(a[0] === ALTRE) - +(b[0] === ALTRE) || perValore(a, b)),
    editori: conta(l.flatMap((s) => s.editore || [])).sort(perNome),
    generi: conta(l.flatMap((s) => s.generi || [])).sort(perNome),
    target: conta(l.flatMap((s) => s.target || [])).sort(perNome),
    /** Quelle con più volumi. */
    top: voci
      .map(([id, s]) => ({ id, titolo: senzaTipo(s.titolo), copie: copie(s) }))
      .filter((x) => x.copie)
      .sort((a, b) => b.copie - a.copie)
      .slice(0, 5),
  }
}

/** I set LEGO, contati in vari modi. Come per i Funko, solo `comprare` guarda quelli che non si hanno. */
export function riepilogoLego(l: [string, Oggetto][]) {
  const miei = l.filter(([, o]) => posseduto(o))
  const gruppi = conta(miei.flatMap(([, o]) => o.gruppo || [])).sort(perNome)
  return {
    set: miei.length,
    temi: gruppi.length,
    pezzi: miei.reduce((a, [, o]) => a + (o.pezzi || 0), 0),
    comprare: l.length - miei.length,
    gruppi,
    /** Quelli con più pezzi; senza numero di pezzi non si possono confrontare. */
    top: miei
      .map(([id, o]) => ({ id, nome: o.nome, pezzi: o.pezzi || 0 }))
      .filter((x) => x.pezzi)
      .sort((a, b) => b.pezzi - a.pezzi)
      .slice(0, 5),
  }
}

/** I Funko Pop, contati in vari modi. Solo `comprare` guarda quelli che non si hanno: l'elenco non li mostra. */
export function riepilogoFunko(l: Oggetto[]) {
  const miei = l.filter(posseduto)
  const nomi = new Map<string, string>()
  /** Lo stesso nome per chi differisce solo per maiuscole o accenti: aprendolo, la ricerca li trova insieme. */
  const unico = (e: string) => nomi.get(norm(e)) ?? (nomi.set(norm(e), e), e)
  const gruppi = conta(miei.flatMap((o) => o.gruppo || [])).sort(perNome)
  return {
    pezzi: miei.length,
    serie: gruppi.length,
    speciali: miei.filter((o) => o.edizione).length,
    comprare: l.length - miei.length,
    gruppi,
    /** "Special Edition, Glow in the Dark" conta in tutte e due: la somma può superare `speciali`. */
    edizioni: conta(miei.flatMap((o) => daElenco(o.edizione || '').map(unico))).sort(perNome),
  }
}
