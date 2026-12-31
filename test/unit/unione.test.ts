import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { aggiuntoIl, annullaVolumi, edizioni, possedute, rinomina, togli } from '../../src/domain/serie'
import type { Dati, Oggetto, Serie } from '../../src/domain/tipi'
import { baseDi, testo, unisci } from '../../src/domain/unione'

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

describe('unione della scheda, campo per campo', () => {
  const prima = serie({ t: 5, titolo: 'Vecchio', editore: 'Uno', cop: 'a.jpg', copOr: true })
  const base = baseDi(con(prima))
  /** Nei due ordini il risultato è lo stesso. */
  const insieme = (x: Serie, y: Serie, b: typeof base | null = base) => {
    const u = unisci(con(x), con(y), b ?? undefined)
    expect(testo(unisci(con(y), con(x), b ?? undefined))).toBe(testo(u))
    return u.serie.a
  }
  const nuova: Serie = { ...prima, t: 10, titolo: 'Nuovo', cop: 'b.jpg', copOr: undefined }

  it('tiene i campi cambiati su dispositivi diversi, e vince su entrambi', () => {
    const u = insieme(nuova, { ...prima, t: 20, segui: true })
    expect(u).toMatchObject({ titolo: 'Nuovo', cop: 'b.jpg', editore: 'Uno', segui: true, t: 21 })
    expect(u).not.toHaveProperty('copOr')
    // chi ha ancora una delle due, anche senza base, la sostituisce per intero
    expect(insieme(u, nuova, null)).toEqual(u)
  })
  it('sullo stesso campo vale la modifica più recente', () => {
    expect(insieme(nuova, { ...prima, t: 20, titolo: 'Altro' })).toMatchObject({ titolo: 'Altro', cop: 'b.jpg' })
  })
  it('una copia rimasta vecchia non rimette i valori di prima', () => {
    const attuale = baseDi(con({ ...nuova, t: 12 }))
    expect(insieme(nuova, { ...nuova, t: 20, titolo: 'Vecchio' }, attuale).titolo).toBe('Vecchio')
    expect(insieme(prima, { ...nuova, t: 20 }, attuale)).toMatchObject({ titolo: 'Nuovo', t: 20 })
  })
  it('senza base vale tutta la scheda più recente', () => {
    expect(insieme(nuova, { ...prima, t: 20, segui: true }, null)).toMatchObject({ titolo: 'Vecchio', t: 20 })
  })
  it('se è eliminata lo decide la modifica più recente', () => {
    const via = { ...prima, t: 20, eliminata: true }
    expect(insieme(nuova, via)).toMatchObject({ eliminata: true, titolo: 'Nuovo' })
    expect(insieme({ ...nuova, t: 30 }, via)).toMatchObject({ eliminata: false })
  })
  it('conserva un campo sconosciuto aggiunto altrove', () => {
    expect(insieme({ ...nuova, futuro: 1 } as Serie, { ...prima, t: 20, segui: true })).toHaveProperty('futuro', 1)
  })
  it('un Funko comprato resta tale anche se altrove si aggiunge una nota', () => {
    const f: Oggetto = { tipo: 'funko', nome: 'Astronauta', cercato: true, eliminato: false, t: 5 }
    const d = (x: Oggetto): Dati => ({ versione: 1, serie: {}, oggetti: { f: x } })
    const comprato: Oggetto = { tipo: 'funko', nome: 'Astronauta', aggiunta: '2027-01-15', eliminato: false, t: 10 }
    expect(unisci(d(comprato), d({ ...f, note: 'Scatola rovinata', t: 20 }), baseDi(d(f))).oggetti!.f).toEqual({
      ...comprato,
      note: 'Scatola rovinata',
      t: 21,
    })
  })
})
