import { describe, expect, it } from 'vitest'
import { campi, serie } from './esempi'
import {
  aggiuntoIl,
  annullaVolumi,
  campiDi,
  comeScritta,
  compra,
  completa,
  copie,
  daComprare,
  edizioni,
  etichette,
  intervallo,
  mancanti,
  numeriInGriglia,
  possedute,
  rinomina,
  salvaSerie,
  togli,
  ultimoSegnato,
} from '../../src/domain/serie'
import type { Serie } from '../../src/domain/tipi'

describe('i volumi mezzi', () => {
  const s = serie({ vol: { 1: [1, 1], 3: [1, 1], 4.5: [1, 1] }, cerca: { '2.5|Regular': [1, 1] }, segui: true })
  it('si contano, ma non risultano mai mancanti', () => {
    expect(possedute(s)).toEqual([1, 3, 4.5])
    expect(copie(s)).toBe(3)
    expect(mancanti(s)).toEqual([2, 4])
    expect(daComprare(s).map(([n]) => n)).toEqual([2, 2.5, 4])
  })
  it('stanno nella griglia al loro posto, e dopo il 4.5 viene il 5', () => {
    expect(numeriInGriglia(s)).toEqual([1, 2, 2.5, 3, 4, 4.5])
    expect(ultimoSegnato(s)).toBe(4)
    expect(numeriInGriglia(togli(s, 4.5, 'Regular'))).toEqual([1, 2, 2.5, 3])
  })
  it('in un intervallo ci sono solo se scritti', () => {
    expect(intervallo(4, 6)).toEqual([4, 5, 6])
    expect(intervallo(4.5, 4.5)).toEqual([4.5])
    expect(intervallo(4.5, 6)).toEqual([4.5, 5, 6])
    expect(intervallo(4, 5.5)).toEqual([4, 5, 5.5])
    expect(intervallo(4.2, 4.5)).toEqual([4.2, 4.5])
    expect([intervallo(5, 2), intervallo(0, 3), intervallo(3, 0)]).toEqual([[], [], []])
  })
  it('hanno le loro edizioni, separate da quelle del volume intero', () => {
    const x = compra(compra(s, 4, 'Regular'), 4.5, 'Variant')
    expect(edizioni(x, 4)).toEqual(['Regular'])
    expect(edizioni(x, 4.5)).toEqual(['Regular', 'Variant'])
  })
})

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
  it('ciò che si ha già non è da comprare, anche se scelto da un dispositivo non aggiornato', () => {
    const s = serie({ vol: { 2: [1, 5] }, ed: { '3|Variant': [1, 5] } })
    const cerca: Serie['cerca'] = { '2|Regular': [1, 9], '2|Variant': [1, 9], '3|Variant': [1, 9] }
    expect(daComprare({ ...s, cerca })).toEqual([[2, 'Variant']])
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
  it('rinominare tiene la data, non tocca il resto e si annulla', () => {
    const s = serie({ conclusa: true, vol: { 1: [1, 1] }, ed: { '2|Variant': [1, 5], '|Fanbok': [1, 6] } })
    const x = rinomina(s, 2, 'Variant', 'Variant Natale')
    expect(x.ed).toMatchObject({ '2|Variant': [0, expect.any(Number)], '2|Variant Natale': [1, expect.any(Number), 5] })
    expect([aggiuntoIl(x, 2), completa(x), copie(x)]).toEqual([5, true, 3])
    const y = annullaVolumi(x, s, x)
    expect([edizioni(y, 2), aggiuntoIl(y, 2)]).toEqual([['Variant'], 5])
    expect(etichette(rinomina(s, '', 'Fanbok', 'Fanbook').ed, '')).toEqual(['Fanbook'])
    expect(rinomina(s, 2, 'Variant', 'Regular').vol[2]).toEqual([1, expect.any(Number), 5])
    // non c'è, o nel frattempo è stata tolta
    expect(rinomina(s, 2, 'Limited', 'Box')).toBe(s)
  })
  it('rinominare con un nome tolto in passato vince su quella modifica', () => {
    const futuro = Date.now() + 1e6 // l'altro dispositivo ha l'orologio avanti
    const s = serie({ ed: { '1|Variant': [1, 5], '1|Limited': [0, futuro] } })
    expect(rinomina(s, 1, 'Variant', 'Limited').ed!['1|Limited']).toEqual([1, futuro + 1, 5])
  })
  it('un volume tolto e rimesso con "Annulla" tiene la data, anche più volte', () => {
    let s = serie({ vol: { 1: [1, 5] }, ed: { '2|Variant': [1, 6] } })
    for (let i = 0; i < 2; i++)
      for (const [n, e, data] of [
        [1, 'Regular', 5],
        [2, 'Variant', 6],
      ] as const) {
        const tolto = togli(s, n, e)
        expect(aggiuntoIl(tolto, n)).toBe(null)
        s = annullaVolumi(tolto, s, tolto)
        expect(aggiuntoIl(s, n)).toBe(data)
      }
    // il momento della modifica resta quello vero, altrimenti un altro dispositivo lo toglierebbe di nuovo
    expect(s.vol[1][1]).toBeGreaterThan(5)
    // riaggiunto a mano è un volume nuovo
    expect(aggiuntoIl(compra(togli(s, 1, 'Regular'), 1, 'Regular'), 1)).toBeGreaterThan(6)
  })
  it("rinominare in un'edizione da comprare la toglie da quelle, e si annulla", () => {
    const s = serie({ ed: { '1|Variant': [1, 5] }, cerca: { '1|Variant Natale': [1, 5], '2|Variant Natale': [1, 5] } })
    const x = rinomina(s, 1, 'Variant', 'Variant Natale')
    expect(daComprare(x)).toEqual([[2, 'Variant Natale']])
    expect(daComprare(annullaVolumi(x, s, x))).toEqual(daComprare(s))
  })
  it("un'edizione scritta con altre maiuscole è la stessa", () => {
    const s = serie({ ed: { '1|Variant Natale': [1, 1] }, cerca: { '1|Funside': [1, 1] } })
    expect(comeScritta(s, 1, 'variant natale')).toBe('Variant Natale')
    expect(comeScritta(s, 1, 'FUNSIDE')).toBe('Funside')
    expect(comeScritta(s, 1, 'REGULAR')).toBe('Regular')
    // un altro volume, o proprio quella che cambia nome: resta come la si scrive
    expect(comeScritta(s, 2, 'Variant natale')).toBe('Variant natale')
    expect(comeScritta(s, 1, 'Variant natale', 'Variant Natale')).toBe('Variant natale')
  })
  it('salvare la scheda conserva edizioni e copertina', () => {
    const s = serie({
      vol: { 1: [1, 1], 2: [1, 1] },
      ed: { '3|Variant': [1, 1], '|Box': [1, 1] },
      cop: 'x.jpg',
      copOr: true,
    })
    const x = salvaSerie(s, { ...campi, posseduti: new Set([1]) })
    expect(x.vol).toMatchObject({ 1: [1, 1], 2: [0, expect.any(Number)] })
    expect(x.ed).toEqual(s.ed)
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
  const comeAperta = { ...campi, editore: 'Uno', posseduti: new Set([1, 2]) }

  it('restano salvando la serie', () => {
    const x = salvaSerie(arrivata, { ...comeAperta, altri: 'Nome', posseduti: new Set([1, 3]) }, aperta)
    expect(x).toMatchObject({ editore: 'Due', altri: 'Nome' })
    expect(possedute(x)).toEqual([1, 3, 8])
    expect(x.ed).toMatchObject({ '|Artbook': [1, 5], '|Box': [1, 1] })
  })
  it('generi e target arrivati nel frattempo restano, e gli stessi generi non sono una modifica', () => {
    const conGeneri = { ...arrivata, target: 'Josei', generi: ['Sport'] }
    expect(salvaSerie(conGeneri, { ...comeAperta, altri: 'Nome' }, aperta)).toMatchObject({
      target: 'Josei',
      generi: ['Sport'],
    })
    const uguali = { ...comeAperta, editore: 'Due', target: 'Josei', generi: ['Sport'] }
    expect(salvaSerie(conGeneri, { ...uguali, posseduti: new Set([1, 2, 8]) })).toEqual(conGeneri)
  })
  it('salvare senza cambiare nulla non tocca la serie', () => {
    expect(salvaSerie(arrivata, comeAperta, aperta)).toEqual(arrivata)
  })
  it('cambiando solo i volumi la scheda non risulta modificata', () => {
    expect(salvaSerie(arrivata, { ...comeAperta, posseduti: new Set([1]) }, aperta).t).toBe(arrivata.t)
  })
})

it('una serie nuova ha tutti i campi, anche quelli lasciati vuoti', () => {
  const x = salvaSerie(undefined, { ...campiDi(), titolo: 'Nuova' })
  expect(x).toMatchObject({ titolo: 'Nuova', editore: '', generi: [], conclusa: false, segui: false, eliminata: false })
  expect(x.vol).toEqual({})
})
