import { describe, expect, it } from 'vitest'
import {
  daElenco,
  daNome,
  daTesto,
  inOrdine,
  inTesto,
  quanti,
  alNumero,
  conGiorno,
  maiuscola,
  perFile,
} from '../../src/domain/testi'

describe('testi', () => {
  it('scrive quanti sono', () => {
    expect([0, 1, 2, 12345].map((n) => quanti(n, 'volume', 'volumi'))).toEqual([
      '0 volumi',
      '1 volume',
      '2 volumi',
      '12.345 volumi',
    ])
  })
  it('mette in ordine senza doppioni, con minuscole e accentate al loro posto', () => {
    expect(inOrdine(['Zeta', 'beta', 'Étoile', 'Alfa', 'Zeta'])).toEqual(['Alfa', 'beta', 'Étoile', 'Zeta'])
  })
  it('legge e scrive gli intervalli', () => {
    expect([...daTesto('1 - 3, 7')!]).toEqual([1, 2, 3, 7])
    expect(daTesto('')!.size).toBe(0)
    expect(daTesto('3-1')).toBeNull()
    expect(daTesto('uno')).toBeNull()
    expect(inTesto([1, 2, 3, 7])).toBe('1-3, 7')
    expect(inTesto([3, 4, 4.5, 5, 5.5, 6, 7])).toBe('3-4, 4.5, 5, 5.5, 6-7')
    expect(inTesto([4.5, 5.5])).toBe('4.5, 5.5')
  })
  it('pulisce le etichette', () => {
    expect(daElenco('variant,  box |x, Variant,')).toEqual(['Variant', 'Box x'])
  })
  it('un nome solo può contenere virgole', () => {
    expect(daNome('  il sole,  la luna |x ')).toBe('Il sole, la luna x')
    expect(daNome(' | ')).toBe('')
  })
  it("l'articolo si adatta al giorno", () => {
    expect(['2024-03-08', '2024-03-11', '2024-03-18', '2024-03-01'].map((d) => conGiorno('dal', d))).toEqual([
      "dall'8 marzo 2024",
      "dall'11 marzo 2024",
      'dal 18 marzo 2024',
      'dal 1 marzo 2024',
    ])
    expect(conGiorno('del', '2024-03-08')).toBe("dell'8 marzo 2024")
  })
  it('mette la maiuscola', () => {
    expect(['gennaio 2027', 'è', ''].map(maiuscola)).toEqual(['Gennaio 2027', 'È', ''])
  })
  it('nomi dei file', () => {
    expect(perFile('Übel: l’asso n. 7!')).toBe('ubel-l-asso-n-7')
    expect(perFile('進撃')).toBe('foto')
    expect(perFile('a'.repeat(59) + ' bc')).toBe('a'.repeat(59))
  })
  it("l'articolo davanti ai numeri", () => {
    expect([1, 5, 8, 11, 18, 80, 88, 108, 4.5, 8.5].map(alNumero)).toEqual([
      "all'1",
      'al 5',
      "all'8",
      "all'11",
      'al 18',
      "all'80",
      "all'88",
      'al 108',
      'al 4.5',
      "all'8.5",
    ])
  })
})
