import { describe, expect, it } from 'vitest'
import {
  campiOggetto,
  compraOggetto,
  daIncollato,
  daRiga,
  eliminaOggetto,
  filtraOggetti,
  salvaOggetto,
  type VoceOggetto,
} from './oggetti'
import type { Dati, Oggetto } from './tipi'
import { unisci } from './unione'

const funko = (x: Partial<Oggetto> = {}): Oggetto => ({ tipo: 'funko', nome: 'Bardo', eliminato: false, t: 5, ...x })

describe('elenco incollato', () => {
  it.each([
    ['Goku #09', 'Goku', '09'],
    ['#9 Goku', 'Goku', '9'],
    ['- Goku (105)', 'Goku', '105'],
    ['• Goku, 105', 'Goku', '105'],
    ['Goku n. 105', 'Goku', '105'],
    ['Goku - 105', 'Goku', '105'],
    ['Goku\t105', 'Goku', '105'],
    ['105;Goku', 'Goku', '105'],
    ['| Goku | 105 |', 'Goku', '105'],
    ['- [ ] Goku 105', 'Goku', '105'],
    ['3. Goku 09', 'Goku', '09'],
    ['12. Goku #09', 'Goku', '09'],
    ['75192 Millennium Falcon', 'Millennium Falcon', '75192'],
    ['75192-1: Millennium Falcon', 'Millennium Falcon', '75192-1'],
    ['10271 Fiat 500', 'Fiat 500', '10271'],
    ['Fiat 500 10271', 'Fiat 500', '10271'],
    ['C-3PO 64', 'C-3PO', '64'],
    ['Spider-Man', 'Spider-Man', ''],
  ])('%s', (riga, nome, numero) => expect(daRiga(riga)).toEqual({ nome, numero }))

  it('salta righe vuote, ripetute e già presenti', () => {
    const presenti: VoceOggetto[] = [['a', funko({ numero: '09', nome: 'Goku' })]]
    expect(daIncollato('goku 9\n\n---\nBardo 1\r\nBardo 1\nBardo 2', presenti)).toEqual({
      nuovi: [
        { nome: 'Bardo', numero: '1' },
        { nome: 'Bardo', numero: '2' },
      ],
      ripetuti: 2,
    })
  })
})

describe('Funko e LEGO', () => {
  it('una scheda aperta applica solo ciò che è cambiato', () => {
    const aperto = funko({ numero: '1', futuro: 1 } as Partial<Oggetto>)
    const arrivato = { ...aperto, note: 'da altrove', t: 9 }
    const x = salvaOggetto(arrivato, 'funko', { ...campiOggetto(aperto), numero: '2' }, undefined, aperto)
    expect(x).toMatchObject({ numero: '2', note: 'da altrove', futuro: 1 })
    expect(x.t).toBeGreaterThan(9)
    expect(salvaOggetto(aperto, 'funko', campiOggetto(aperto))).toBe(aperto)
  })
  it('un campo svuotato sparisce', () => {
    const x = salvaOggetto(
      funko({ note: 'x', cop: 'a.jpg' }),
      'funko',
      campiOggetto(funko()),
      null,
      funko({ note: 'x' }),
    )
    expect(x).not.toHaveProperty('note')
    expect(x).not.toHaveProperty('cop')
  })
  it('comprato entra con la data di oggi, annullato torna da comprare', () => {
    const x = compraOggetto(funko({ cercato: true }), true, '2027-01-02')
    expect(x).toMatchObject({ aggiunta: '2027-01-02' })
    expect(x).not.toHaveProperty('cercato')
    const y = compraOggetto(x, false)
    expect(y.cercato).toBe(true)
    expect(y).not.toHaveProperty('aggiunta')
  })
  it('tra due dispositivi vale la modifica più recente, in qualsiasi ordine', () => {
    const a: Dati = { versione: 1, serie: {}, oggetti: { x: funko(), y: funko() } }
    const b: Dati = { versione: 1, serie: {}, oggetti: { x: eliminaOggetto(funko(), true) } }
    for (const u of [unisci(a, b), unisci(b, a)]) {
      expect(u.oggetti!.x.eliminato).toBe(true)
      expect(Object.keys(u.oggetti!).sort()).toEqual(['x', 'y'])
    }
  })
  it('cerca per nome, numero e serie', () => {
    const voci: VoceOggetto[] = [
      ['a', funko({ nome: 'Città', numero: '10', gruppo: 'Mare' })],
      ['b', funko({ nome: 'Bardo', numero: '9' })],
    ]
    const trova = (cerca: string, gruppo = '') => filtraOggetti(voci, cerca, gruppo, 'numero').map(([id]) => id)
    expect(trova('')).toEqual(['b', 'a'])
    expect([trova('citta mare'), trova('#10'), trova('9'), trova('', 'Mare')]).toEqual([['a'], ['a'], ['b'], ['a']])
  })
})
