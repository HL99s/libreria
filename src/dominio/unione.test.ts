import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { possedute } from './serie'
import type { Dati, Serie } from './tipi'
import { testo, unisci } from './unione'

const con = (s: Serie): Dati => ({ versione: 1, serie: { a: s } })

describe('unione', () => {
  it('tiene i volumi aggiunti su dispositivi diversi', () => {
    const u = unisci(con(serie({ vol: { 1: [1, 5] } })), con(serie({ vol: { 2: [1, 6] } })))
    expect(possedute(u.serie.a)).toEqual([1, 2])
  })
  it('per lo stesso volume vale la modifica più recente, in qualsiasi ordine', () => {
    const a = con(serie({ t: 9, titolo: 'Nuovo', vol: { 1: [1, 5] } }))
    const b = con(serie({ t: 2, vol: { 1: [0, 6] }, ed: { '1|Variant': [1, 3] } }))
    expect(testo(unisci(a, b))).toBe(testo(unisci(b, a)))
    expect(unisci(a, b).serie.a).toMatchObject({ titolo: 'Nuovo', vol: { 1: [0, 6] }, ed: { '1|Variant': [1, 3] } })
  })
  it('non perde serie e conserva i campi che non conosce', () => {
    const x = { ...serie(), futuro: 1 } as Serie
    const u = unisci({ versione: 1, serie: { a: x } }, { serie: { b: serie() } })
    expect(Object.keys(u.serie)).toEqual(['a', 'b'])
    expect(u.serie.a).toHaveProperty('futuro', 1)
  })
})
