import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { filtra, ordina, trovata, trovataPer, type Filtri } from '../../src/domain/ricerca'
import { parole } from '../../src/domain/testi'
import type { Voce } from '../../src/domain/tipi'

describe('ricerca', () => {
  const s = serie({ titolo: 'Città', editore: 'J-POP', vol: { 1: [1, 7] }, ed: { '1|Variant Funside': [1, 8] } })
  it('cerca senza accenti nei titoli e nelle edizioni', () => {
    expect(trovata(s, parole('citta funside'))).toBe(true)
    expect(trovata(s, parole('citta box'))).toBe(false)
    expect(trovataPer(s, parole('citta funside'))).toEqual({ ho: '1 Variant Funside', voglio: '' })
    expect(trovataPer({ ...s, cerca: { '2|Deluxe': [1, 9] } }, parole('deluxe'))).toEqual({
      ho: '',
      voglio: '2 Deluxe',
    })
  })
  it("non distingue l'apostrofo dritto da quello curvo dell'iPhone", () => {
    expect(trovata(serie({ titolo: "Alba d'acciaio" }), parole('d\u2019acciaio'))).toBe(true)
    expect(trovata(serie({ titolo: 'Alba d\u2019acciaio' }), parole("d'acciaio"))).toBe(true)
  })
  it("l'ordine per numero di volumi conta tutte le edizioni, come sulla copertina", () => {
    const voci: Voce[] = [
      ['a', serie({ titolo: 'A', vol: { 1: [1, 1], 2: [1, 1] } })],
      ['b', serie({ titolo: 'B', vol: { 1: [1, 1] }, ed: { '1|Variant': [1, 1], '1|Limited': [1, 1] } })],
    ]
    expect(ordina(voci, 'volumi').map(([id]) => id)).toEqual(['b', 'a'])
  })
  it('i filtri si sommano', () => {
    const voci: Voce[] = [
      ['a', serie({ titolo: 'A', segui: true, vol: { 1: [1, 1], 2: [1, 1] } })],
      ['b', serie({ titolo: 'B (novel)', segui: true, vol: { 2: [1, 1] } })],
      ['c', serie({ titolo: 'C', conclusa: true, segui: true, vol: { 1: [1, 1], 3: [1, 1] } })],
      // ha un volume saltato, ma non è seguita
      ['d', serie({ titolo: 'D', ed: { '2|Box': [1, 1] } })],
    ]
    const trova = (f: Partial<Filtri>) =>
      filtra(voci, { cerca: '', stato: 'tutte', altri: [], genere: '', target: '', ...f }).map(([id]) => id)
    expect(trova({})).toEqual(['a', 'b', 'c', 'd'])
    expect(trova({ stato: 'seguite' })).toEqual(['a', 'b'])
    expect(trova({ stato: 'complete' })).toEqual(['c'])
    expect(trova({ altri: ['speciali', 'uno'] })).toEqual(['d'])
    // conta come la copertina: un numero in due edizioni sono due volumi
    voci.push(['e', serie({ titolo: 'E', vol: { 1: [1, 1] }, ed: { '1|Variant': [1, 1] } })])
    expect(trova({ altri: ['uno'] })).toEqual(['b', 'd'])
    expect(trova({ cerca: 'box' })).toEqual(['d'])
    voci.push(['f', serie({ titolo: 'F', target: 'Shonen', generi: ['Azione', 'Sport'] })])
    voci.push(['g', serie({ titolo: 'G', target: 'Josei', generi: ['Sport'] })])
    expect(trova({ genere: 'Sport' })).toEqual(['f', 'g'])
    expect(trova({ genere: 'Sport', target: 'Josei' })).toEqual(['g'])
    expect(trova({ cerca: 'azione shonen' })).toEqual(['f'])
  })
})
