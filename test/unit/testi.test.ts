import { describe, expect, it } from 'vitest'
import { daElenco, daTesto, inTesto, alNumero, perFile } from '../../src/domain/testi'

describe('testi', () => {
  it('legge e scrive gli intervalli', () => {
    expect([...daTesto('1 - 3, 7')!]).toEqual([1, 2, 3, 7])
    expect(daTesto('')!.size).toBe(0)
    expect(daTesto('3-1')).toBeNull()
    expect(daTesto('uno')).toBeNull()
    expect(inTesto([1, 2, 3, 7])).toBe('1-3, 7')
  })
  it('pulisce le etichette', () => {
    expect(daElenco('variant,  box |x, Variant,')).toEqual(['Variant', 'Box x'])
  })
  it('nomi dei file', () => {
    expect(perFile('Übel: l’asso n. 7!')).toBe('ubel-l-asso-n-7')
    expect(perFile('進撃')).toBe('foto')
    expect(perFile('a'.repeat(59) + ' bc')).toBe('a'.repeat(59))
  })
  it("l'articolo davanti ai numeri", () => {
    expect([1, 5, 8, 11, 18, 80, 88, 108].map(alNumero)).toEqual([
      "all'1",
      'al 5',
      "all'8",
      "all'11",
      'al 18',
      "all'80",
      "all'88",
      'al 108',
    ])
  })
})
