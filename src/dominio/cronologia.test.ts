import { describe, expect, it } from 'vitest'
import { cronologia } from './cronologia'
import { serie } from './esempi'
import type { Voce } from './tipi'

const il = (mese: number, g: number, ora = 12) => new Date(2027, mese - 1, g, ora).getTime()
const IMPORTATA = il(1, 1)

describe('cronologia', () => {
  const voci: Voce[] = [
    [
      'a',
      serie({
        vol: { 1: [1, IMPORTATA], 3: [1, il(2, 5, 10)], 2: [1, il(2, 5, 11)], 4: [0, il(2, 6)] },
        ed: { '2|Variant': [1, il(2, 5)], '|Fanbook': [1, il(2, 5)], '|Box': [1, il(2, 5)] },
      }),
    ],
    ['b', serie({ vol: { 1: [1, IMPORTATA], 2: [1, il(2, 5, 20)], 3: [1, il(3, 1)] } })],
  ]
  it('raggruppa per mese, giorno e serie, dal più recente, senza ciò che è stato tolto', () => {
    const { mesi } = cronologia(voci)
    expect(mesi.map((m) => [m.mese, m.giorni.map((g) => [g.giorno, g.serie.map((x) => x.id)])])).toEqual([
      ['2027-03', [['2027-03-01', ['b']]]],
      ['2027-02', [['2027-02-05', ['b', 'a']]]],
    ])
    expect(mesi[1].giorni[0].serie[1]).toMatchObject({
      regular: [2, 3],
      speciali: [[2, 'Variant']],
      extra: ['Box', 'Fanbook'],
    })
  })
  it('conta come le copertine e tiene a parte le importazioni', () => {
    const { mesi, iniziali } = cronologia(voci)
    expect(mesi.map((m) => m.copie)).toEqual([1, 5]) // il box non conta
    expect(iniziali).toBe(2)
  })
  it('un volume rimesso con "Annulla" resta nel giorno in cui era entrato', () => {
    const { mesi } = cronologia([['a', serie({ vol: { 1: [1, il(5, 1), il(4, 2)] } })]])
    expect(mesi[0].giorni[0].giorno).toBe('2027-04-02')
  })
})
