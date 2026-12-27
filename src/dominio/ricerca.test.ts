import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { alterna, parole, trovata, trovataPer } from './ricerca'

describe('ricerca', () => {
  const s = serie({ titolo: 'Città', editore: 'J-POP', vol: { 1: [1, 7] }, ed: { '1|Variant Funside': [1, 8] } })
  it('cerca senza accenti nei titoli e nelle edizioni', () => {
    expect(trovata(s, parole('citta funside'))).toBe(true)
    expect(trovata(s, parole('citta box'))).toBe(false)
    expect(trovataPer(s, parole('citta funside'))).toBe('1 Variant Funside')
  })
  it('manga e novel si escludono', () => {
    expect(alterna(['complete', 'manga'], 'novel')).toEqual(['complete', 'novel'])
    expect(alterna(['novel'], 'novel')).toEqual([])
  })
})
