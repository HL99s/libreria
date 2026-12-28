import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { riepilogo } from './riepilogo'

describe('riepilogo', () => {
  const s = serie({ titolo: 'Città', editore: 'J-POP', vol: { 1: [1, 7] }, ed: { '1|Variant Funside': [1, 8] } })
  it('conta copie e ignora le importazioni', () => {
    const r = riepilogo([s, serie({ titolo: 'B', vol: { 1: [1, 7] } })])
    expect(r).toMatchObject({
      serie: 2,
      volumi: 2,
      copie: 3,
      speciali: 1,
      edizioni: [
        ['Regular', 2],
        ['Variant', 1],
      ],
    })
    expect(r.recenti).toMatchObject([{ titolo: 'Città', volumi: [1] }])
  })
  it('gli extra entrano nelle copie, tranne i box, e hanno la loro riga', () => {
    const r = riepilogo([{ ...s, ed: { ...s.ed, '|Fanbook': [1, 7], '|Box': [1, 7] } }])
    expect(r).toMatchObject({ volumi: 1, copie: 3, speciali: 1 })
    expect(r.edizioni).toEqual([
      ['Regular', 1],
      ['Variant', 1],
      ['Extra', 1],
    ])
    // stesso numero della copertina
    expect(r.top).toEqual([['Città', 3]])
  })
})
