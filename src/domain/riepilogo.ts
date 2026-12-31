import { elencoOggetti } from './oggetti'
import { attive, completa, copie, daComprare, dividi, elenco, extraContati, possedute, regolari } from './serie'
import { norm } from './testi'
import { REGULAR, type Dati, type Serie } from './tipi'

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

export function riepilogo(l: Serie[]) {
  const somma = (f: (s: Serie) => number) => l.reduce((a, s) => a + f(s), 0)
  const regular = somma((s) => regolari(s).length)
  const speciali = l
    .flatMap((s) => attive(s.ed).map(dividi))
    .filter(([n]) => n)
    .map(([, e]) => GRUPPI.find(([, x]) => x.test(norm(e)))?.[0] || ALTRE)
  const ordineGruppi = [REGULAR, ...GRUPPI.map(([g]) => g), EXTRA, ALTRE]
  return {
    serie: l.length,
    volumi: somma((s) => possedute(s).length),
    copie: somma(copie),
    speciali: speciali.length,
    complete: l.filter(completa).length,
    comprare: somma((s) => daComprare(s).length),
    edizioni: [[REGULAR, regular] as Riga, ...conta(speciali), [EXTRA, somma((s) => extraContati(s).length)] as Riga]
      .filter((x) => x[1])
      .sort((a, b) => ordineGruppi.indexOf(a[0]) - ordineGruppi.indexOf(b[0]))
      .sort((a, b) => +(a[0] === ALTRE) - +(b[0] === ALTRE) || perValore(a, b)),
    editori: conta(l.flatMap((s) => s.editore || [])).sort(perValore),
    generi: conta(l.flatMap((s) => s.generi || [])).sort(perNome),
    target: conta(l.flatMap((s) => s.target || [])).sort(perNome),
    top: l
      .map((s): Riga => [s.titolo, copie(s)])
      .filter((x) => x[1])
      .sort(perValore)
      .slice(0, 5),
  }
}
