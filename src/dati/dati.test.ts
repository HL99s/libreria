import { describe, expect, it } from 'vitest'
import { alterna, trovata, trovataPer, parole } from './ricerca'
import { riepilogo } from './riepilogo'
import { annullaCompra, compra, completa, daComprare, edizioni, mancanti, possedute, salvaSerie, salvaVolume } from './serie'
import { daElenco, daTesto, inTesto } from './testi'
import type { Dati, Serie } from './tipi'
import { testo, unisci } from './unione'

const serie = (x: Partial<Serie> = {}): Serie => ({
  titolo: 'Prova', usciti: 0, prossima: '', conclusa: false, segui: false, eliminata: false, t: 1, vol: {}, ...x,
})
const con = (s: Serie): Dati => ({ versione: 1, serie: { a: s } })
const campi = {
  titolo: 'Prova', altri: '', editore: '', aggiunta: '', usciti: 0, posseduti: new Set<number>(), extra: '',
  prossima: '', conclusa: false, segui: false,
}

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

describe('serie', () => {
  it('i mancanti vanno da comprare solo se la serie è seguita', () => {
    const s = serie({ usciti: 3, vol: { 1: [1, 1] }, cerca: { '1|Variant': [1, 1] } })
    expect(mancanti(s)).toEqual([2, 3])
    expect(daComprare(s)).toEqual([[1, 'Variant']])
    expect(daComprare({ ...s, segui: true })).toEqual([[1, 'Variant'], [2, 'Regular'], [3, 'Regular']])
  })
  it('una variant basta a completare', () => {
    expect(completa(serie({ usciti: 1, conclusa: true, ed: { '1|Variant': [1, 1] } }))).toBe(true)
  })
  it('compra e annulla tornano al punto di partenza', () => {
    const s = serie({ cerca: { '4|Regular': [1, 1] } })
    const c = compra(s, 4, 'Regular')
    expect([possedute(c), daComprare(c)]).toEqual([[4], []])
    const d = annullaCompra(c, 4, 'Regular', true)
    expect([possedute(d), daComprare(d)]).toEqual([[], [[4, 'Regular']]])
    expect(possedute(s)).toEqual([]) // l'originale non cambia
  })
  it('aggiungere un volume che c\'è già non toglie edizioni', () => {
    const s = serie({ ed: { '2|Box': [1, 1] } })
    expect(edizioni(salvaVolume(s, 2, { ho: 'Regular', voglio: '' }, true), 2)).toEqual(['Regular', 'Box'])
    expect(edizioni(salvaVolume(s, 2, { ho: 'Regular', voglio: '' }, false), 2)).toEqual(['Regular'])
  })
  it('salvare la scheda conserva edizioni e copertina', () => {
    const s = serie({ vol: { 1: [1, 1], 2: [1, 1] }, ed: { '3|Variant': [1, 1], '|Box': [1, 1] }, cop: 'x.jpg', copOr: true })
    const x = salvaSerie(s, { ...campi, posseduti: new Set([1]), extra: 'Fanbook' })
    expect(x.vol).toMatchObject({ 1: [1, 1], 2: [0, expect.any(Number)] })
    expect(x.ed).toMatchObject({ '3|Variant': [1, 1], '|Box': [0, expect.any(Number)], '|Fanbook': [1, expect.any(Number)] })
    expect(x).toMatchObject({ cop: 'x.jpg', copOr: true })
    expect(salvaSerie(s, { ...campi, copertina: null })).not.toHaveProperty('cop')
    expect(salvaSerie(s, { ...campi, copertina: 'y.jpg' })).not.toHaveProperty('copOr')
  })
})

// la scheda si apre su `aperta`; prima di Salva arriva `arrivata` da un altro dispositivo
describe('modifiche arrivate mentre una scheda è aperta', () => {
  const aperta = serie({ editore: 'Uno', usciti: 5, vol: { 1: [1, 1], 2: [1, 1] }, ed: { '|Box': [1, 1], '1|Variant': [1, 1] } })
  const arrivata = serie({
    ...aperta, editore: 'Due', t: 5, vol: { ...aperta.vol, 8: [1, 5] },
    ed: { ...aperta.ed, '|Artbook': [1, 5], '1|Limited': [1, 5] }, cerca: { '1|Deluxe': [1, 5] },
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
    expect(daComprare(x)).toEqual([[1, 'Box'], [1, 'Deluxe']])
  })
  it('una data passata conta come volume uscito anche scrivendo la successiva', () => {
    const s = serie({ usciti: 5, prossima: '2020-01-01' })
    expect(salvaSerie(s, { ...campi, usciti: 6, prossima: '2090-01-01' }, s)).toMatchObject({ usciti: 6, prossima: '2090-01-01' })
  })
})

describe('ricerca e riepilogo', () => {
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
  it('conta copie e ignora le importazioni', () => {
    const r = riepilogo([s, serie({ titolo: 'B', vol: { 1: [1, 7] } })])
    expect(r).toMatchObject({ serie: 2, volumi: 2, copie: 3, speciali: 1, edizioni: [['Regular', 2], ['Variant', 1]] })
    expect(r.recenti).toMatchObject([{ titolo: 'Città', volumi: [1] }])
  })
})
