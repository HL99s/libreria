import { crc32, deflateRawSync } from 'node:zlib'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fileDati } from '../../src/domain/esportazione'
import { cosaCambia, daArchivi, leggiArchivio, sostituisci } from '../../src/domain/importazione'
import { elenco, entrato, regolari } from '../../src/domain/serie'
import type { Dati, Oggetto, Serie } from '../../src/domain/tipi'
import { testo, unisci } from '../../src/domain/unione'
import { zip, type FileZip } from '../../src/domain/zip'

const serie = (x: Partial<Serie> = {}): Serie => ({
  titolo: 'Alba',
  editore: 'Uno',
  conclusa: false,
  eliminata: false,
  t: 10,
  vol: { 1: [1, 10], 2: [1, 10] },
  ...x,
})
const funko = (x: Partial<Oggetto> = {}): Oggetto => ({ tipo: 'funko', nome: 'Bardo', eliminato: false, t: 10, ...x })
const con = (s: Record<string, Serie>, oggetti?: Record<string, Oggetto>): Dati => ({
  versione: 1,
  serie: s,
  ...(oggetti && { oggetti }),
})

describe('la collezione torna com’è nella copia', () => {
  const copia = con({ a: serie(), b: serie({ titolo: 'Bosco' }) }, { f: funko() })
  const ora = con(
    {
      a: serie({ t: 20, editore: 'Sbagliato', vol: { 1: [1, 10], 2: [0, 20], 3: [1, 20], 4: [1, 20] } }),
      b: serie({ titolo: 'Bosco', t: 20, eliminata: true }),
      c: serie({ titolo: 'Cometa', t: 20 }),
      n: serie({ titolo: 'Nave (novel)', t: 20 }),
    },
    { f: funko({ nome: 'Altro', t: 20 }), l: funko({ tipo: 'lego', nome: 'Faro', t: 20 }) },
  )
  const { presenti } = daArchivi([copia])
  const poi = sostituisci(ora, copia, presenti)

  it('annulla errori ed eliminazioni e toglie ciò che non c’era', () => {
    expect(elenco(poi).map(([id]) => id)).toEqual(['a', 'b', 'n'])
    expect(poi.serie.a.editore).toBe('Uno')
    expect(regolari(poi.serie.a)).toEqual([1, 2])
    expect(entrato(poi.serie.a.vol[2])).toBe(10)
    expect(poi.oggetti!.f.nome).toBe('Bardo')
  })
  it('una collezione che non c’è nel file resta com’è', () => {
    expect(presenti).toEqual(['manga', 'funko'])
    expect(poi.serie.n).toBe(ora.serie.n)
    expect(poi.oggetti!.l).toBe(ora.oggetti!.l)
  })
  it('un’altra scheda aperta con i dati di prima non li rimette', () => {
    expect(testo(unisci(ora, poi))).toBe(testo(poi))
  })
  it('dice cosa si perde', () => {
    expect(cosaCambia(ora, poi)).toEqual({ via: '1 serie', cambiate: 2, volumi: 2 })
    expect(cosaCambia(copia, copia)).toEqual({ via: '', cambiate: 0, volumi: 0 })
  })
  it('con l’app vuota tiene i momenti della copia', () => {
    expect(sostituisci(con({}), copia, presenti)).toBe(copia)
  })
  it('annullando torna ciò che c’era', () => {
    expect(cosaCambia(ora, sostituisci(poi, ora))).toEqual({ via: '', cambiate: 0, volumi: 0 })
    expect(elenco(sostituisci(poi, ora)).map(([id]) => id)).toEqual(elenco(ora).map(([id]) => id))
    expect(elenco(sostituisci(copia, con({})))).toEqual([])
  })
})

describe('contenuto rifiutato', () => {
  const leggi =
    (s: unknown, versione: unknown = 1) =>
    () =>
      leggiArchivio(JSON.stringify({ versione, serie: { a: { ...serie(), ...(s as object) } } }))
  it('accetta ciò che l’app scrive, anche con campi che non conosce', () => {
    for (const [, t] of fileDati(con({ a: serie({ aggiunta: '', cop: 'a-1.jpg' }) }, { f: funko({ pezzi: 3 }) })))
      expect(testo(leggiArchivio(t)!) + '\n').toBe(t)
    expect(leggi({ futuro: { x: 1 } })()!.serie!.a).toHaveProperty('futuro')
  })
  it('accetta i volumi mezzi', () => {
    const mezzi = { vol: { 4.5: [1, 1] }, ed: { '12.5|Variant': [1, 1] }, cerca: { '2.5|Regular': [1, 1] } }
    expect(leggi(mezzi)()!.serie!.a).toMatchObject(mezzi)
  })
  it.each([
    ['titolo', { titolo: undefined }],
    ['momento', { t: 'ieri' }],
    ['momento fuori dal calendario', { t: 1e20 }],
    ['volumi', { vol: undefined }],
    ['volume enorme', { vol: { 999999999: [1, 1] } }],
    ['numero di volume', { vol: { '4.': [1, 1] } }],
    ['segno', { vol: { 1: 1 } }],
    ['edizioni', { ed: { Variant: [1, 1] } }],
    ['data', { aggiunta: '2026-99-99' }],
    ['generi', { generi: 'Azione' }],
    ['nome della foto', { cop: '../../dati/manga.json' }],
  ])('%s', (_, s) => {
    expect(leggi(s)).toThrow('rovinato')
  })
  it('versione futura, testo rovinato, altri file', () => {
    expect(leggi({}, 2)).toThrow('più recente')
    expect(() => leggiArchivio('{"serie":')).toThrow('rovinato')
    expect(leggiArchivio('{"name":"altro"}')).toBeUndefined()
    expect(() => leggiArchivio('{"versione":1,"oggetti":{"f":{"tipo":"auto","nome":"A","t":1}}}')).toThrow('rovinato')
  })
})

/** Come lo rifanno iPhone e Mac: compresso, con le misure dopo il contenuto, campi in più e un commento. */
function ricompresso(file: [string, Buffer][]) {
  const parti: Buffer[] = []
  const indice: Buffer[] = []
  let inizio = 0
  for (const [nome, contenuto] of file) {
    const n = Buffer.from(nome)
    const c = deflateRawSync(contenuto)
    const extra = Buffer.from([0x55, 0x54, 1, 0, 0])
    const qui = Buffer.alloc(30)
    qui.writeUInt32LE(0x04034b50, 0)
    qui.writeUInt16LE(8, 6)
    qui.writeUInt16LE(8, 8)
    qui.writeUInt16LE(n.length, 26)
    qui.writeUInt16LE(extra.length, 28)
    const dopo = Buffer.alloc(16)
    dopo.writeUInt32LE(0x08074b50, 0)
    const i = Buffer.alloc(46)
    i.writeUInt32LE(0x02014b50, 0)
    i.writeUInt16LE(8, 8)
    i.writeUInt16LE(8, 10)
    i.writeUInt32LE(crc32(contenuto), 16)
    i.writeUInt32LE(c.length, 20)
    i.writeUInt32LE(contenuto.length, 24)
    i.writeUInt16LE(n.length, 28)
    i.writeUInt16LE(extra.length, 30)
    i.writeUInt32LE(inizio, 42)
    const p = Buffer.concat([qui, n, extra, c, dopo])
    parti.push(p)
    indice.push(i, n, extra)
    inizio += p.length
  }
  const elenco = Buffer.concat(indice)
  const fine = Buffer.alloc(22)
  fine.writeUInt32LE(0x06054b50, 0)
  fine.writeUInt16LE(file.length, 10)
  fine.writeUInt32LE(elenco.length, 12)
  fine.writeUInt32LE(inizio, 16)
  fine.writeUInt16LE(8, 20)
  return Buffer.concat([...parti, elenco, fine, Buffer.from('commento')])
}

describe('lettura del file', () => {
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} }))
  const dati = con({ a: serie({ cop: 'a.jpg' }), b: serie({ titolo: 'Bosco', cop: 'b.jpg' }) }, { f: funko() })
  const foto = Buffer.from('una foto finta')
  const file = (b: BlobPart) => new File([b], 'copia.zip')
  const leggi = async (b: BlobPart) => (await import('../../src/services/importa')).leggiCopia(file(b))
  const nostro = (f: [string, Buffer][]) =>
    Buffer.concat(
      zip(
        f.map(([n, c]): FileZip => [n, new Uint8Array(c)]),
        new Date(2026, 11, 31),
      ),
    )
  const contenuto: [string, Buffer][] = [
    ...fileDati(dati).map(([n, t]): [string, Buffer] => [n, Buffer.from(t)]),
    ['copertine/manga/a.jpg', foto],
    ['copertine/manga/vecchia.jpg', foto],
  ]

  it('quello dell’app e quello ricompresso, con una cartella in più e i file del Mac', async () => {
    const rifatto = ricompresso([
      ...contenuto.map(([n, c]): [string, Buffer] => ['libreria-2026-12-31/' + n, c]),
      ['__MACOSX/libreria-2026-12-31/dati/._manga.json', foto],
      ['libreria-2026-12-31/.DS_Store', foto],
    ])
    for (const b of [nostro(contenuto), rifatto]) {
      const c = await leggi(b)
      expect(c.dati).toEqual(dati)
      expect([...c.foto].map(([n, x]) => [n, Buffer.from(x).toString()])).toEqual([['a.jpg', 'una foto finta']])
      expect(c.senzaFoto).toBe(1)
    }
  })
  it('rifiuta quelli rovinati, incompleti, estranei o troppo grandi', async () => {
    const b = nostro(contenuto)
    const cambiato = Buffer.from(b)
    cambiato[b.indexOf('una foto')]++
    await expect(leggi(cambiato)).rejects.toThrow('rovinato')
    await expect(leggi(b.subarray(0, b.length / 2))).rejects.toThrow('rovinato')
    await expect(leggi('ciao')).rejects.toThrow('non è un .zip')
    await expect(leggi(nostro([['dati/altro.json', Buffer.from('{}')]]))).rejects.toThrow("non c'è una collezione")
    const enorme = ricompresso([['dati/manga.json', Buffer.alloc(301e6)]])
    expect(enorme.length).toBeLessThan(1e6)
    await expect(leggi(enorme)).rejects.toThrow('troppo grande')
  })
})
