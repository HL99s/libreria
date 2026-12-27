import { describe, expect, it } from 'vitest'
import { campi, serie } from './esempi'
import {
  annullaVolumi,
  compra,
  completa,
  daComprare,
  edizioni,
  mancanti,
  possedute,
  prossimoVolume,
  salvaSerie,
  salvaVolume,
  usciti,
} from './serie'
import type { Mappa } from './tipi'

describe('serie', () => {
  it('i mancanti vanno da comprare solo se la serie è seguita', () => {
    const s = serie({ usciti: 3, vol: { 1: [1, 1] }, cerca: { '1|Variant': [1, 1] } })
    expect(mancanti(s)).toEqual([2, 3])
    expect(daComprare(s)).toEqual([[1, 'Variant']])
    expect(daComprare({ ...s, segui: true })).toEqual([
      [1, 'Variant'],
      [2, 'Regular'],
      [3, 'Regular'],
    ])
  })
  it('una variant basta a completare', () => {
    expect(completa(serie({ usciti: 1, conclusa: true, ed: { '1|Variant': [1, 1] } }))).toBe(true)
  })
  it('compra e annulla tornano al punto di partenza', () => {
    const s = serie({ cerca: { '4|Regular': [1, 1] } })
    const c = compra(s, 4, 'Regular')
    expect([possedute(c), daComprare(c)]).toEqual([[4], []])
    const d = annullaVolumi(c, s, c)
    expect([possedute(d), daComprare(d)]).toEqual([[], [[4, 'Regular']]])
    expect(possedute(s)).toEqual([]) // l'originale non cambia
  })
  it('annullare non tocca ciò che è arrivato dopo e vince sulla modifica annullata', () => {
    const s = serie({ vol: { 1: [1, 1] } })
    const c = compra(s, 2, 'Regular')
    const arrivato = { ...c, vol: { ...c.vol, 9: [1, 5] as [1, number] } }
    const d = annullaVolumi(arrivato, s, c)
    expect(possedute(d)).toEqual([1, 9])
    expect(d.vol[2][0]).toBe(0)
    expect(d.vol[2][1]).toBeGreaterThan(c.vol[2][1])
  })
  it('il prossimo volume viene dopo quelli usciti e quelli che si avevano già', () => {
    const giorno = (g: string) => new Date(g + 'T12:00').getTime()
    const ho = (n: number, t: string) =>
      Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, [1, giorno(t)]]))
    const quattro = serie({ vol: ho(4, '2024-01-01') as Mappa, prossima: '2090-01-01' })
    expect(prossimoVolume(quattro)).toBe(5)
    expect(usciti(quattro)).toBe(4)
    // passata la data il 5 manca; comprato, non fa comparire il 6
    const uscito = { ...quattro, prossima: '2024-06-01' }
    expect(mancanti(uscito)).toEqual([5])
    expect(mancanti(compra(uscito, 5, 'Regular'))).toEqual([])
    // preso qualche giorno prima della data
    const anticipo = serie({ usciti: 4, vol: ho(5, '2024-05-30') as Mappa, prossima: '2024-06-01' })
    expect(mancanti(anticipo)).toEqual([])
  })
  it("aggiungere un volume che c'è già non toglie edizioni", () => {
    const s = serie({ ed: { '2|Box': [1, 1] } })
    expect(edizioni(salvaVolume(s, 2, { ho: 'Regular', voglio: '' }, true), 2)).toEqual(['Regular', 'Box'])
    expect(edizioni(salvaVolume(s, 2, { ho: 'Regular', voglio: '' }, false), 2)).toEqual(['Regular'])
  })
  it('salvare la scheda conserva edizioni e copertina', () => {
    const s = serie({
      vol: { 1: [1, 1], 2: [1, 1] },
      ed: { '3|Variant': [1, 1], '|Box': [1, 1] },
      cop: 'x.jpg',
      copOr: true,
    })
    const x = salvaSerie(s, { ...campi, posseduti: new Set([1]), extra: 'Fanbook' })
    expect(x.vol).toMatchObject({ 1: [1, 1], 2: [0, expect.any(Number)] })
    expect(x.ed).toMatchObject({
      '3|Variant': [1, 1],
      '|Box': [0, expect.any(Number)],
      '|Fanbook': [1, expect.any(Number)],
    })
    expect(x).toMatchObject({ cop: 'x.jpg', copOr: true })
    expect(salvaSerie(s, { ...campi, copertina: null })).not.toHaveProperty('cop')
    expect(salvaSerie(s, { ...campi, copertina: 'y.jpg' })).not.toHaveProperty('copOr')
  })
})

// la scheda si apre su `aperta`; prima di Salva arriva `arrivata` da un altro dispositivo
describe('modifiche arrivate mentre una scheda è aperta', () => {
  const aperta = serie({
    editore: 'Uno',
    usciti: 5,
    vol: { 1: [1, 1], 2: [1, 1] },
    ed: { '|Box': [1, 1], '1|Variant': [1, 1] },
  })
  const arrivata = serie({
    ...aperta,
    editore: 'Due',
    t: 5,
    vol: { ...aperta.vol, 8: [1, 5] },
    ed: { ...aperta.ed, '|Artbook': [1, 5], '1|Limited': [1, 5] },
    cerca: { '1|Deluxe': [1, 5] },
  })
  const comeAperta = { ...campi, editore: 'Uno', usciti: 5, posseduti: new Set([1, 2]), extra: 'Box' }

  it('restano salvando la serie', () => {
    const x = salvaSerie(arrivata, { ...comeAperta, altri: 'Nome', posseduti: new Set([1, 3]) }, aperta)
    expect(x).toMatchObject({ editore: 'Due', altri: 'Nome' })
    expect(possedute(x)).toEqual([1, 3, 8])
    expect(x.ed).toMatchObject({ '|Artbook': [1, 5], '|Box': [1, 1] })
  })
  it('salvare senza cambiare nulla non tocca la serie', () => {
    expect(salvaSerie(arrivata, comeAperta, aperta)).toEqual(arrivata)
  })
  it('cambiando solo i volumi la scheda non risulta modificata', () => {
    expect(salvaSerie(arrivata, { ...comeAperta, posseduti: new Set([1]) }, aperta).t).toBe(arrivata.t)
  })
  it('restano salvando un volume', () => {
    const x = salvaVolume(arrivata, 1, { ho: 'Regular', voglio: 'Box' }, false, aperta)
    expect(edizioni(x, 1)).toEqual(['Regular', 'Limited'])
    expect(daComprare(x)).toEqual([
      [1, 'Box'],
      [1, 'Deluxe'],
    ])
  })
  it('una data passata conta come volume uscito anche scrivendo la successiva', () => {
    const s = serie({ usciti: 5, prossima: '2020-01-01' })
    expect(salvaSerie(s, { ...campi, usciti: 6, prossima: '2090-01-01' }, s)).toMatchObject({
      usciti: 6,
      prossima: '2090-01-01',
    })
  })
})
