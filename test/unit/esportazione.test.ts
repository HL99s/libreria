import { crc32 } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { copertineDi, fileDati } from '../../src/domain/esportazione'
import type { Dati, Serie } from '../../src/domain/tipi'
import { zip } from '../../src/domain/zip'
import { leggiZip } from '../leggiZip'

const serie = (x: Partial<Serie>): Serie => ({ titolo: 'A', conclusa: false, eliminata: false, t: 1, vol: {}, ...x })
const dati: Dati = {
  versione: 1,
  serie: { a: serie({ cop: 'a.jpg' }), b: serie({ cop: 'b.jpg', eliminata: true }), c: serie({}) },
  oggetti: { f: { tipo: 'funko', nome: 'F', cop: 'f.jpg', eliminato: false, t: 1 } },
}

describe('esportazione', () => {
  it('ogni collezione nel suo file, eliminati compresi, senza file per quelle vuote', () => {
    const f = Object.fromEntries(fileDati(dati))
    expect(Object.keys(f)).toEqual(['dati/manga.json', 'dati/funko.json'])
    expect(JSON.parse(f['dati/manga.json'])).toEqual({ versione: 1, serie: dati.serie })
    expect(JSON.parse(f['dati/funko.json'])).toEqual({ versione: 1, oggetti: dati.oggetti })
  })
  it('i file della demo sono segnati, quelli veri no', () => {
    const segnati = (demo?: boolean) => fileDati(dati, demo).map(([, t]) => JSON.parse(t).demo)
    expect(segnati(true)).toEqual([true, true])
    expect(segnati()).toEqual([undefined, undefined])
  })
  it('solo le foto in uso', () => {
    expect(copertineDi(dati)).toEqual([
      ['manga', 'a.jpg'],
      ['funko', 'f.jpg'],
    ])
  })
  it('il file .zip si rilegge uguale', () => {
    const byte = Uint8Array.from({ length: 5000 }, (_, i) => (i * 7) % 256)
    const b = Buffer.concat(
      zip(
        [
          ['dati/però.json', new TextEncoder().encode('città')],
          ['vuoto', new Uint8Array()],
          ['copertine/a.jpg', byte],
        ],
        new Date(2026, 11, 31, 18, 30, 10),
      ),
    )
    const f = leggiZip(b)
    expect(f.map((x) => x.nome)).toEqual(['dati/però.json', 'vuoto', 'copertine/a.jpg'])
    expect(f[0].contenuto.toString()).toBe('città')
    expect(f[2].contenuto).toEqual(Buffer.from(byte))
    for (const x of f) expect(x.controllo).toBe(crc32(x.contenuto))
  })
})
