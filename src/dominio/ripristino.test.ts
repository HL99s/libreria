import { describe, expect, it } from 'vitest'
import { serie } from './esempi'
import { diAllora, differenzeInParole, differenzeOggetto, ripristinaOggetto, ripristinaSerie } from './ripristino'
import { entrato } from './serie'
import type { Oggetto, Serie } from './tipi'
import { unisci } from './unione'

// quello che resta dopo la sincronizzazione con un dispositivo che ha ancora i dati sbagliati
const sulDispositivo = (ora: Serie, poi?: Serie) =>
  unisci({ versione: 1, serie: { a: ora } }, { serie: poi ? { a: poi } : {} }).serie.a

describe('ripristino', () => {
  const allora = serie({ editore: 'Uno', t: 5, vol: { 1: [1, 2], 2: [1, 2] }, ed: { '1|Box': [1, 2] } })
  const domani = Date.now() + 86_400_000 // un dispositivo con l'orologio avanti

  it("rimettere il file vecchio così com'è non basta", () => {
    const ora = serie({ ...allora, vol: { 1: [1, 2], 2: [0, 9] } })
    expect(sulDispositivo(ora, allora).vol[2][0]).toBe(0)
  })
  it('vince sui dispositivi, per scheda, volumi ed edizioni', () => {
    const ora = serie({
      editore: 'Due',
      t: domani,
      vol: { 1: [1, 2], 2: [0, domani], 3: [1, 9] },
      ed: { '1|Box': [0, 9], '|Artbook': [1, 9] },
      cerca: { '4|Regular': [1, 9] },
    })
    const x = sulDispositivo(ora, ripristinaSerie(ora, allora))
    expect(x).toMatchObject({ editore: 'Uno', eliminata: false })
    expect([1, 2, 3].map((n) => x.vol[n][0])).toEqual([1, 1, 0])
    expect(x.vol[1]).toEqual([1, 2]) // ciò che non cambia conserva la sua data
    expect([x.ed!['1|Box'][0], x.ed!['|Artbook'][0], x.cerca!['4|Regular'][0]]).toEqual([1, 0, 0])
    expect(differenzeInParole(allora, x)).toEqual([])
  })
  it('ciò che ritorna conserva il giorno in cui era entrato', () => {
    const prima = serie({
      vol: { 1: [1, 100], 2: [1, 300, 200] },
      ed: { '1|Limited': [1, 150] },
      cerca: { '3|Regular': [1, 160] },
    })
    const ora = serie({
      vol: { 1: [0, 400], 2: [0, 400] },
      ed: { '1|Limited': [0, 400] },
      cerca: { '3|Regular': [0, 400] },
    })
    const x = sulDispositivo(ora, ripristinaSerie(ora, prima))
    expect([x.vol[1], x.vol[2], x.ed!['1|Limited']].map(entrato)).toEqual([100, 200, 150])
    expect(x.vol[1][1]).toBeGreaterThan(400) // ma vince sui dispositivi
    expect(x.cerca!['3|Regular']).toHaveLength(2)
  })
  it('riporta una serie eliminata ed elimina quella che non esisteva', () => {
    const eliminata = serie({ ...allora, eliminata: true, t: 9 })
    expect(sulDispositivo(eliminata, ripristinaSerie(eliminata, allora)).eliminata).toBe(false)
    expect(sulDispositivo(allora, ripristinaSerie(allora, undefined)).eliminata).toBe(true)
    expect(sulDispositivo(allora, ripristinaSerie(allora, eliminata)).eliminata).toBe(true)
  })
  it('una modifica fatta dopo il ripristino resta', () => {
    const ora = serie({ ...allora, vol: { 1: [1, 2], 2: [0, 9] } })
    const x = ripristinaSerie(ora, allora)!
    const poi = serie({ ...x, vol: { ...x.vol, 2: [0, x.vol[2][1] + 1] } })
    expect(sulDispositivo(poi, x).vol[2][0]).toBe(0)
  })
  it('se non cambia nulla non tocca la serie', () => {
    const ora = serie({ ...allora, t: 50, vol: { ...allora.vol, 7: [0, 9] } })
    expect(ripristinaSerie(ora, allora)).toBe(ora)
  })
  it('non riporta i campi tolti dai dati', () => {
    const vecchia = { ...allora, usciti: 9, prossima: '2020-01-01' } as Serie
    expect(ripristinaSerie(allora, vecchia)).toBe(allora)
    const x = ripristinaSerie(serie({ ...allora, editore: 'Due' }), vecchia)!
    expect(x.editore).toBe('Uno')
    expect(x).not.toHaveProperty('usciti')
    expect(x).not.toHaveProperty('prossima')
    expect(differenzeInParole(allora, vecchia)).toEqual([])
  })
  it('spiega le differenze', () => {
    const ora = serie({ editore: 'Due', vol: { 1: [1, 2], 5: [1, 2], 6: [1, 2] } })
    expect(differenzeInParole(ora, allora)).toEqual([
      'editore: Due -> Uno',
      '+ volumi 2',
      '- volumi 5-6',
      '+ edizioni: Box del volume 1',
    ])
    expect(differenzeInParole(ora, undefined)).toEqual(['viene eliminata'])
    expect(differenzeInParole(undefined, allora)[0]).toBe('ritorna nella collezione')
  })
})

describe('ripristino con più collezioni', () => {
  const faro: Oggetto = { tipo: 'lego', nome: 'Faro', eliminato: false, t: 5 }
  it("non tocca le collezioni che allora non c'erano", () => {
    const prima = diAllora({ manga: { versione: 1, serie: { a: serie(), b: serie({ titolo: 'B (novel)' }) } } })
    expect([...prima.presenti]).toEqual(['manga', 'novel'])
    const soloManga = diAllora({ manga: { versione: 1, serie: { a: serie() } }, lego: { versione: 1, oggetti: {} } })
    expect([...soloManga.presenti]).toEqual(['manga', 'lego'])
  })
  it('riporta un oggetto eliminato, con una data che vince sui dispositivi', () => {
    const ora = { ...faro, eliminato: true, t: 9 }
    const x = ripristinaOggetto(ora, faro)!
    expect([x.eliminato, x.t > 9]).toEqual([false, true])
    expect(differenzeOggetto(ora, x)).toEqual(['ritorna nella collezione'])
    expect(ripristinaOggetto(faro, { ...faro, t: 2 })).toBe(faro)
    expect(differenzeOggetto({ ...faro, numero: '1' }, faro)).toEqual(['numero: 1 -> niente'])
    expect(ripristinaOggetto(faro, undefined)!.eliminato).toBe(true)
  })
})
