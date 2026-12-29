import { expect, it } from 'vitest'
import { daFile } from './collezioni'

const base = { tipo: 'funko', nome: 'Astronauta', eliminato: false, t: 5 }
const letto = (o: object) => daFile({ versione: 1, oggetti: { a: { ...base, ...o } } }, 'funko')!.oggetti!.a

it("legge l'edizione anche dal nome che aveva prima, senza cambiare il resto", () => {
  expect(letto({ variante: 'Chase', altro: 1 })).toEqual({ ...base, edizione: 'Chase', altro: 1 })
  expect(letto({ edizione: 'Chase' })).toEqual({ ...base, edizione: 'Chase' })
  expect(letto({})).toEqual(base)
})

it('se un dispositivo non aggiornato ha scritto il nome vecchio, vale quello', () => {
  expect(letto({ edizione: 'Chase', variante: 'Deluxe' })).toEqual({ ...base, edizione: 'Deluxe' })
})
