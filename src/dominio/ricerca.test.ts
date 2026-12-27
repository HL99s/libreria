import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { filtra, parole, trovata, trovataPer, type Filtri } from './ricerca'
import type { Voce } from './tipi'

describe('ricerca', () => {
  const s = serie({ titolo: 'Città', editore: 'J-POP', vol: { 1: [1, 7] }, ed: { '1|Variant Funside': [1, 8] } })
  it('cerca senza accenti nei titoli e nelle edizioni', () => {
    expect(trovata(s, parole('citta funside'))).toBe(true)
    expect(trovata(s, parole('citta box'))).toBe(false)
    expect(trovataPer(s, parole('citta funside'))).toBe('1 Variant Funside')
  })
  it('i filtri si sommano', () => {
    const voci: Voce[] = [
      ['a', serie({ titolo: 'A', segui: true, vol: { 1: [1, 1], 2: [1, 1] } })],
      ['b', serie({ titolo: 'B (novel)', segui: true, vol: { 2: [1, 1] } })],
      ['c', serie({ titolo: 'C', conclusa: true, segui: true, vol: { 1: [1, 1], 3: [1, 1] } })],
      // ha un volume saltato, ma nessuno ha detto di volerla completare
      ['d', serie({ titolo: 'D', ed: { '2|Box': [1, 1] } })],
    ]
    const trova = (f: Partial<Filtri>) =>
      filtra(voci, { cerca: '', stato: 'tutte', tipo: 'tutti', altri: [], ...f }).map(([id]) => id)
    expect(trova({})).toEqual(['a', 'b', 'c', 'd'])
    expect(trova({ stato: 'incomplete' })).toEqual(['a', 'b'])
    expect(trova({ stato: 'incomplete', tipo: 'novel' })).toEqual(['b'])
    expect(trova({ stato: 'complete' })).toEqual(['c'])
    expect(trova({ altri: ['speciali', 'uno'] })).toEqual(['d'])
    expect(trova({ cerca: 'box' })).toEqual(['d'])
  })
})
