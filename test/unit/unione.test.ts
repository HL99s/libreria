import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { aggiuntoIl, annullaVolumi, edizioni, possedute, rinomina, togli } from '../../src/domain/serie'
import type { Dati, Serie } from '../../src/domain/tipi'
import { testo, unisci } from '../../src/domain/unione'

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
  it('un "Annulla" vince sul volume tolto già arrivato altrove, e la data resta', () => {
    const s = serie({ vol: { 1: [1, 5] } })
    const tolto = togli(s, 1, 'Regular')
    const rimesso = annullaVolumi(tolto, s, tolto)
    for (const u of [unisci(con(tolto), con(rimesso)), unisci(con(rimesso), con(tolto))])
      expect([possedute(u.serie.a), aggiuntoIl(u.serie.a, 1)]).toEqual([[1], 5])
  })
  it('un nome nuovo vince su chi, prima, aveva aggiunto e tolto la stessa edizione', () => {
    const s = serie({ ed: { '1|Variant': [1, 5] } })
    const altrove = { ...s, ed: { ...s.ed, '1|Limited': [0, 9] } } as Serie
    const u = unisci(con(rinomina(s, 1, 'Variant', 'Limited')), con(altrove)).serie.a
    expect([edizioni(u, 1), aggiuntoIl(u, 1)]).toEqual([['Limited'], 5])
  })
  it('non perde serie e conserva i campi che non conosce', () => {
    const x = { ...serie(), futuro: 1 } as Serie
    const u = unisci({ versione: 1, serie: { a: x } }, { serie: { b: serie() } })
    expect(Object.keys(u.serie)).toEqual(['a', 'b'])
    expect(u.serie.a).toHaveProperty('futuro', 1)
  })
})
