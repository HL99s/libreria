// Dati inventati per le prove.
import type { Serie } from './tipi'

export const serie = (x: Partial<Serie> = {}): Serie => ({
  titolo: 'Prova',
  usciti: 0,
  prossima: '',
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
  aggiunta: '',
  usciti: 0,
  posseduti: new Set<number>(),
  extra: '',
  prossima: '',
  conclusa: false,
  segui: false,
}
