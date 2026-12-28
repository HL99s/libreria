import { describe, expect, it } from 'vitest'
import { campi, serie } from './esempi'
import { annullaVolumi, compra, completa, copie, daComprare, mancanti, possedute, salvaSerie, togli } from './serie'
import type { Serie } from './tipi'

describe('serie', () => {
  it('i mancanti vanno da comprare solo se la serie è seguita', () => {
    const s = serie({ vol: { 1: [1, 1], 4: [1, 1] }, cerca: { '1|Variant': [1, 1] } })
    expect(mancanti(s)).toEqual([2, 3])
    expect(daComprare(s)).toEqual([[1, 'Variant']])
    expect(daComprare({ ...s, segui: true })).toEqual([
      [1, 'Variant'],
      [2, 'Regular'],
      [3, 'Regular'],
    ])
  })
  it('le copie contano ogni edizione e gli extra, ma non i box senza numero né ciò che è stato tolto', () => {
    const ed: Serie['ed'] = { '1|Variant': [1, 1], '2|Limited': [1, 1], '3|Variant': [0, 1] }
    const s = serie({ vol: { 1: [1, 1], 4: [0, 1] }, ed })
    expect(possedute(s)).toEqual([1, 2])
    expect(copie(s)).toBe(3)
    const con = (...extra: string[]) =>
      copie({ ...s, ed: { ...ed, ...Object.fromEntries(extra.map((e) => ['|' + e, [1, 1]])) } })
    expect(con('Fanbook', 'Art works')).toBe(5)
    expect(con('Box', 'Cofanetto vuoto', "Collector's Box")).toBe(3)
    expect(con('Boxer artbook')).toBe(4)
    expect(copie({ ...s, ed: { ...ed, '1|Variant box': [1, 1] } })).toBe(4)
  })
  it('una variant basta a completare', () => {
    expect(completa(serie({ conclusa: true, ed: { '1|Variant': [1, 1] } }))).toBe(true)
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
  it('completa lo decide solo chi la segna, e allora non manca più nulla', () => {
    const vol: Serie['vol'] = { 1: [1, 1], 3: [1, 1] }
    expect(completa(serie({ vol: { 1: [1, 1], 2: [1, 1] } }))).toBe(false)
    expect(completa(serie({ conclusa: true, vol }))).toBe(true)
    expect(daComprare(serie({ conclusa: true, segui: true, vol }))).toEqual([])
    expect(completa(serie({ conclusa: true }))).toBe(false)
  })
  it('togliere un volume a una serie completa la rende incompleta, e si annulla', () => {
    const s = serie({ conclusa: true, vol: { 1: [1, 1], 2: [1, 1] }, ed: { '2|Box': [1, 1] } })
    const senzaRegular = togli(s, 2, 'Regular')
    expect(completa(senzaRegular)).toBe(true)
    const x = togli(senzaRegular, 2, 'Box')
    expect([possedute(x), completa(x)]).toEqual([[1], false])
    expect(completa(annullaVolumi(x, s, x))).toBe(true)
    // un'edizione che non si ha non cambia nulla
    expect(togli(s, 5, 'Regular')).toBe(s)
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
  const comeAperta = { ...campi, editore: 'Uno', posseduti: new Set([1, 2]), extra: 'Box' }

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
})
