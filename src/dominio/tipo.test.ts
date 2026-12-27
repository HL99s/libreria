import { expect, it } from 'vitest'
import { serie } from './esempi'
import { conTipo, senzaTipo } from './tipo'

it('il tipo sta nel titolo, che non cambia se non serve', () => {
  expect(senzaTipo('Cometa (novel)')).toBe('Cometa')
  expect(conTipo('Cometa', 'novel')).toBe('Cometa (novel)')
  expect(conTipo('Cometa', 'manga', serie({ titolo: 'Cometa (novel)' }))).toBe('Cometa')
  expect(conTipo('Cometa', 'novel', serie({ titolo: 'Cometa (Novel)' }))).toBe('Cometa (Novel)')
  expect(conTipo('Light novel club', 'novel')).toBe('Light novel club')
})
