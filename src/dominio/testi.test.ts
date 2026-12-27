import { describe, expect, it } from 'vitest'
import { daElenco, daTesto, inTesto } from './testi'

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
})
