import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { conE, situazione } from '../../src/domain/situazione'
import type { Mappa, Serie } from '../../src/domain/tipi'

const segna = (...k: (string | number)[]): Mappa => Object.fromEntries(k.map((x) => [x, [1, 1]]))
const di = (vol: number[], ed: string[] = [], x: Partial<Serie> = {}) => {
  const { totale, diCui, numeri } = situazione(serie({ vol: segna(...vol), ed: segna(...ed), ...x }))
  return [[totale, diCui].filter(Boolean).join(' '), numeri]
}

it('gli elenchi finiscono con "e"', () => {
  expect(['', '5-8', '1, 3', '1, 3-4, 6'].map(conE)).toEqual(['', '5-8', '1 e 3', '1, 3-4 e 6'])
})

describe('situazione', () => {
  it('dice il totale e da cosa è composto', () => {
    expect(di([1, 2, 3, 4])).toEqual(['Hai 4 volumi', "Dall'1 al 4"])
    expect(di([1, 2, 3, 4], ['1|Variant'])).toEqual([
      'Hai 5 volumi (di cui 1 edizione speciale)',
      "4 volumi diversi, dall'1 al 4",
    ])
    expect(di([1, 2], ['1|Variant', '2|Limited', '|Fanbook', '|Box'])).toEqual([
      'Hai 5 volumi (di cui 2 edizioni speciali e 1 extra)',
      "2 volumi diversi, dall'1 al 2",
    ])
    expect(di([1], ['|Fanbook'])[0]).toBe('Hai 2 volumi (di cui 1 extra)')
  })
  it('conta anche i volumi che si hanno solo in edizione speciale', () => {
    expect(di([1, 2], ['3|Variant'])).toEqual(['Hai 3 volumi (di cui 1 edizione speciale)', "Dall'1 al 3"])
    expect(di([], ['1|Variant'])).toEqual(['Hai 1 volume (in edizione speciale)', ''])
    expect(di([], ['1|Variant', '2|Variant'])).toEqual(['Hai 2 volumi (tutti in edizione speciale)', "Dall'1 al 2"])
  })
  it('dice quanti sono i volumi diversi, solo se il totale conta altro', () => {
    expect(di([1, 2, 4], ['1|Variant', '4|Limited'])[1]).toBe("3 volumi diversi, dall'1 al 4 (manca il 3)")
    expect(di([1, 2], ['|Fanbook'])[1]).toBe("2 volumi diversi, dall'1 al 2")
    expect(di([1, 2], ['|Box'])[1]).toBe("Dall'1 al 2")
  })
  it('dice i numeri che mancano, o quanti se sono sparsi', () => {
    expect(di([1, 2, 4])[1]).toBe("Dall'1 al 4 (manca il 3)")
    expect(di([1, 7, 9])[1]).toBe("Dall'1 al 9 (mancano 2-6 e 8)")
    expect(di([1, 2, 3, 4, 5, 6, 7, 9])[1]).toBe("Dall'1 al 9 (manca l'8)")
    expect(di([5, 7])[1]).toBe('Dal 5 al 7 (mancano 1-4 e 6)')
    expect(di([1, 3, 5, 7, 9])[1]).toBe("Dall'1 al 9 (mancano 4 numeri)")
  })
  it('un numero solo, solo extra o niente', () => {
    expect(di([])).toEqual(['Non hai ancora nessun volume', ''])
    expect(di([], ['|Box'])).toEqual(['Non hai ancora nessun volume', ''])
    expect(di([], ['|Fanbook', '|Artbook'])).toEqual(['Hai 2 volumi (solo extra)', ''])
    expect(di([1])).toEqual(['Hai 1 volume', ''])
    expect(di([5])).toEqual(['Hai solo il volume 5', ''])
    expect(di([5], ['5|Variant'])).toEqual(['Hai 2 volumi (di cui 1 edizione speciale)', 'Volume 5'])
  })
  it('serie completa', () => {
    const conclusa = { conclusa: true }
    expect(di([1], [], conclusa)).toEqual(['Hai il volume unico', ''])
    expect(di([1], ['1|Variant'], conclusa)).toEqual(['Hai 2 volumi (di cui 1 edizione speciale)', 'Volume unico'])
    expect(di([1, 2, 3], [], conclusa)).toEqual(['Hai tutti e 3 i volumi', ''])
    expect(di([1, 2], ['3|Variant'], conclusa)).toEqual(['Hai tutti e 3 i volumi (di cui 1 edizione speciale)', ''])
    expect(di([1, 2], ['1|Variant'], conclusa)).toEqual([
      'Hai 3 volumi (di cui 1 edizione speciale)',
      "2 volumi diversi, tutti dall'1 al 2",
    ])
    // segnata completa con volumi saltati: "tutti" non sarebbe vero
    expect(di([1, 3], [], conclusa)).toEqual(['Hai 2 volumi', "Dall'1 al 3 (manca il 2)"])
  })
})
