// Ogni campo fa il giro completo: dal modulo ai dati, e da un file esportato all'app.
import { describe, expect, it } from 'vitest'
import { fileDati } from '../../src/domain/esportazione'
import { codici, daFile, NOMI_COLLEZIONI, diSerie, parte, type Collezione } from '../../src/domain/collezioni'
import { leggiArchivio } from '../../src/domain/importazione'
import { campiOggetto, salvaOggetto, type CampiOggetto } from '../../src/domain/oggetti'
import { inBreve } from '../../src/domain/riepilogo'
import { campiDi, salvaSerie, type CampiSerie } from '../../src/domain/serie'
import type { Dati, Oggetto, Serie } from '../../src/domain/tipi'

describe('ogni campo del modulo si salva e si rilegge', () => {
  const pieno: CampiOggetto = {
    nome: 'Faro',
    numero: '12',
    gruppo: 'Mare',
    edizione: 'Chase',
    pezzi: '30',
    note: 'Nota',
    aggiunta: '2027-01-02',
    cercato: true,
  }
  it('Funko e LEGO', () => {
    for (const v of Object.values(pieno)) expect(v).toBeTruthy()
    expect(campiOggetto(salvaOggetto(undefined, 'funko', pieno))).toEqual(pieno)
  })
  it('serie', () => {
    const pieni: CampiSerie = {
      titolo: 'Alba',
      altri: 'Dawn',
      editore: 'Uno',
      target: 'Josei',
      generi: ['Sport'],
      aggiunta: '2027-01-02',
      posseduti: new Set([1]),
      conclusa: true,
      segui: true,
    }
    for (const v of Object.values(pieni)) expect(v).toBeTruthy()
    expect(campiDi(salvaSerie(undefined, pieni))).toEqual(pieni)
  })
})

describe('un file importato con un campo di un altro genere si rifiuta', () => {
  const serie: Required<Serie> = {
    titolo: 'A',
    altri: 'B',
    editore: 'C',
    target: 'Josei',
    generi: ['Sport'],
    aggiunta: '2027-01-02',
    cop: 'a.jpg',
    copOr: true,
    conclusa: true,
    segui: true,
    eliminata: false,
    t: 1,
    vol: { 1: [1, 1] },
    ed: { '|Box': [1, 1] },
    cerca: { '2|Regular': [1, 1] },
  }
  const oggetto: Required<Oggetto> = {
    tipo: 'funko',
    nome: 'A',
    numero: '1',
    gruppo: 'B',
    edizione: 'C',
    pezzi: 1,
    note: 'D',
    aggiunta: '2027-01-02',
    cop: 'a.jpg',
    cercato: true,
    eliminato: false,
    t: 1,
  }
  const leggi = (x: object) => () => leggiArchivio(JSON.stringify({ versione: 1, ...x }))
  // un sì o un no di un altro genere non ferma l'app
  const campi = (x: object) =>
    Object.entries(x)
      .filter(([, v]) => typeof v !== 'boolean')
      .map(([k]) => k)
  it.each(campi(serie))('serie: %s', (k) => {
    expect(leggi({ serie: { a: serie } })).not.toThrow()
    expect(leggi({ serie: { a: { ...serie, [k]: { x: 1 } } } })).toThrow('rovinato')
  })
  it.each(campi(oggetto))('Funko e LEGO: %s', (k) => {
    expect(leggi({ oggetti: { a: oggetto } })).not.toThrow()
    expect(leggi({ oggetti: { a: { ...oggetto, [k]: { x: 1 } } } })).toThrow('rovinato')
  })
})

describe('ogni collezione', () => {
  const una = (c: Collezione): Dati =>
    diSerie(c)
      ? {
          versione: 1,
          serie: { a: { titolo: c === 'novel' ? 'A (novel)' : 'A', conclusa: false, eliminata: false, t: 1, vol: {} } },
        }
      : { versione: 1, serie: {}, oggetti: { a: { tipo: c, nome: 'A', eliminato: false, t: 1 } } }
  it.each(NOMI_COLLEZIONI)('%s: non sembra vuota, e una copia esportata si rilegge', (c) => {
    const d = una(c)
    expect(inBreve(d)).not.toBe('')
    const [[, t], ...altri] = fileDati(d)
    expect(altri).toEqual([])
    expect(codici(daFile(leggiArchivio(t), c))).toEqual(codici(parte(d, c)))
  })
})
