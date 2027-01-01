import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { inBreve, riepilogo, riepilogoFunko } from '../../src/domain/riepilogo'
import type { Oggetto, Serie, Voce } from '../../src/domain/tipi'

const voci = (...l: Serie[]) => l.map((s, i): Voce => [String(i), s])

describe('riepilogo', () => {
  const s = serie({ titolo: 'Città', editore: 'J-POP', vol: { 1: [1, 7] }, ed: { '1|Variant Funside': [1, 8] } })
  it('conta serie, volumi e copie', () => {
    const r = riepilogo(voci(s, serie({ titolo: 'B', vol: { 1: [1, 7] } })))
    expect(r).toMatchObject({
      serie: 2,
      volumi: 2,
      edizioni: [['Variant', 1]],
    })
  })
  it('una serie conta in ognuno dei suoi generi', () => {
    const r = riepilogo(
      voci(
        serie({ generi: ['Commedia', 'Sport'], target: 'Shonen', editore: 'Zeta' }),
        serie({ generi: ['Sport'], editore: 'Alfa' }),
        serie({ generi: ['Azione'] }),
      ),
    )
    // a pari numero in ordine alfabetico
    expect(r.editori).toEqual([
      ['Alfa', 1],
      ['Zeta', 1],
    ])
    expect(r.generi).toEqual([
      ['Sport', 2],
      ['Azione', 1],
      ['Commedia', 1],
    ])
    expect(r.target).toEqual([['Shonen', 1]])
  })
  it('gli extra entrano nelle copie, tranne i box, e hanno la loro riga', () => {
    const r = riepilogo(voci({ ...s, ed: { ...s.ed, '|Fanbook': [1, 7], '|Box': [1, 7] } }))
    expect(r.volumi).toBe(1)
    expect(r.edizioni).toEqual([
      ['Variant', 1],
      ['Extra', 1],
    ])
    // stesso numero della copertina
    expect(r.top).toEqual([{ id: '0', titolo: 'Città', copie: 3 }])
  })
})

it('i Funko: quelli da comprare si contano a parte, e due edizioni insieme valgono per tutte e due', () => {
  const funko = (x: Partial<Oggetto>): Oggetto => ({ tipo: 'funko', nome: 'X', eliminato: false, t: 1, ...x })
  const r = riepilogoFunko([
    funko({ gruppo: 'Mare', edizione: 'Special Edition, Glow in the Dark' }),
    funko({ gruppo: 'Mare', edizione: 'glow in the dark' }),
    funko({ gruppo: 'Fiabe' }),
    funko({}),
    funko({ gruppo: 'Spazio', edizione: 'Chase', cercato: true }),
  ])
  expect(r).toEqual({
    pezzi: 4,
    serie: 2,
    speciali: 2,
    comprare: 1,
    gruppi: [
      ['Mare', 2],
      ['Fiabe', 1],
    ],
    edizioni: [
      ['Glow in the Dark', 2],
      ['Special Edition', 1],
    ],
  })
})

it("in breve: conta ciò che c'è, non le voci eliminate", () => {
  const oggetto = { nome: 'X', eliminato: false, t: 1 }
  expect(
    inBreve({
      versione: 1,
      serie: { a: serie(), b: serie(), c: serie({ eliminata: true }) },
      oggetti: { f: { ...oggetto, tipo: 'funko' }, l: { ...oggetto, tipo: 'lego', cercato: true } },
    }),
  ).toBe('2 serie, 1 Funko Pop e 1 set LEGO')
  expect(inBreve({ versione: 1, serie: { c: serie({ eliminata: true }) } })).toBe('')
})
