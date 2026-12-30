// Dati inventati per le prove.
import type { Serie } from '../../src/domain/tipi'

export const serie = (x: Partial<Serie> = {}): Serie => ({
  titolo: 'Prova',
  conclusa: false,
  segui: false,
  eliminata: false,
  t: 1,
  vol: {},
  ...x,
})
/** I campi della finestra "Modifica serie", vuoti. */
export const campi = {
  titolo: 'Prova',
  altri: '',
  editore: '',
  target: '',
  generi: [],
  aggiunta: '',
  posseduti: new Set<number>(),
  conclusa: false,
  segui: false,
}
