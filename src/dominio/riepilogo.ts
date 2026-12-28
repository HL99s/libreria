import { attive, completa, copie, daComprare, dividi, entrato, extraContati, possedute, regolari } from './serie'
import { giorno, norm } from './testi'
import { REGULAR, type Serie } from './tipi'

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
function conta(nomi: string[]): Riga[] {
  const m = new Map<string, number>()
  for (const n of nomi) m.set(n, (m.get(n) || 0) + 1)
  return [...m]
}

/** Aggiunte recenti per serie e giorno. Se più serie hanno lo stesso istante è un'importazione e non conta. */
function ultimiAggiunti(l: Serie[]) {
  const voci = l.flatMap((s) => [
    ...regolari(s).map((n) => ({ s, n, t: entrato(s.vol[n]) })),
    ...attive(s.ed)
      .filter((k) => k[0] !== '|')
      .map((k) => ({ s, n: +dividi(k)[0], t: entrato(s.ed![k]) })),
  ])
  const istanti = new Map<number, Set<Serie>>()
  for (const { s, t } of voci) istanti.set(t, (istanti.get(t) || new Set<Serie>()).add(s))
  const gruppi = new Map<string, { titolo: string; giorno: string; t: number; volumi: Set<number> }>()
  for (const { s, n, t } of voci) {
    if (istanti.get(t)!.size > 1) continue
    const g = giorno(t)
    const v = gruppi.get(g + s.titolo) || { titolo: s.titolo, giorno: g, t: 0, volumi: new Set<number>() }
    v.t = Math.max(v.t, t)
    v.volumi.add(n)
    gruppi.set(g + s.titolo, v)
  }
  return [...gruppi.values()]
    .sort((a, b) => b.t - a.t)
    .slice(0, 5)
    .map((g) => ({ ...g, volumi: [...g.volumi].sort((a, b) => a - b) }))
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
    top: l
      .map((s): Riga => [s.titolo, copie(s)])
      .filter((x) => x[1])
      .sort(perValore)
      .slice(0, 5),
    recenti: ultimiAggiunti(l),
  }
}
