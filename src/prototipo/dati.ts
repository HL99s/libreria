import { REGULAR, type Dati, type Mappa, type Serie } from '../dominio/tipi'
import { deposito, useDeposito } from '../servizi/deposito'

const T = 1_700_000_000_000
const segna = (...k: (string | number)[]): Mappa => Object.fromEntries(k.map((x) => [x, [1, T]]))
const fino = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const serie = (titolo: string, editore: string, vol: number[], x: Partial<Serie> = {}): Serie => ({
  titolo,
  editore,
  usciti: 0,
  prossima: '',
  conclusa: false,
  segui: false,
  eliminata: false,
  aggiunta: '2024-03-01',
  t: T,
  vol: segna(...vol),
  ...x,
})

/** Collezione inventata, con i casi che mettono alla prova la grafica. */
const inventata: Dati = {
  versione: 1,
  serie: {
    alba: serie("Alba d'acciaio", 'Editore Uno', fino(14), { usciti: 14, conclusa: true, ed: segna('1|Variant') }),
    bosco: serie('Il bosco che cammina', 'Editore Due', [1, 2, 3, 5, 6], {
      usciti: 9,
      ed: segna('3|Variant Natale', '4|Limited', '|Artbook'),
      cerca: segna('7|Variant'),
    }),
    cometa: serie('Cometa (novel)', 'Editore Due', fino(2), { usciti: 6 }),
    drago: serie('Drago di carta', 'Editore Tre', fino(2), { altri: 'Paper Dragon', usciti: 5, segui: true }),
    eco: serie('Eco', 'Editore Uno', [1], { ed: segna('1|Limited', '1|Variant') }),
    faro: serie("Il guardiano del faro all'altro capo del mondo", 'Editore Tre', fino(7), { usciti: 7 }),
    gatti: serie('Gatti di mezzanotte', 'Editore Uno', fino(11), { usciti: 12 }),
    isola: serie('Isola zero', 'Editore Due', fino(63), { usciti: 72 }),
    kendo: serie('Kendo club!', 'Editore Uno', fino(20), { usciti: 20, conclusa: true }),
    luna: serie('Luna park', 'Editore Tre', [1, 2, 4], { usciti: 4, conclusa: true }),
    neve: serie('Neve a luglio', 'Editore Due', [1], { usciti: 1, conclusa: true }),
    orologio: serie("L'orologiaio (novel)", 'Editore Uno', fino(3), { usciti: 3 }),
    rotta: serie('Rotta per Saturno', 'Editore Tre', fino(8), { usciti: 15 }),
    volpe: serie('Volpe', 'Editore Uno', [], { cerca: segna('1|' + REGULAR) }),
  },
}

const dati = deposito(inventata)
export const useDati = () => useDeposito(dati)

export interface Messaggio {
  testo: string
  annulla: () => void
}
const messaggio = deposito<Messaggio | null>(null)
export const useMessaggio = () => useDeposito(messaggio)
export const chiudiMessaggio = () => messaggio.set(null)

/** Modifica una serie, o la crea. Con `testo` mostra un messaggio che permette di annullare. */
export function cambia(id: string, f: (s: Serie) => Serie, testo?: string) {
  const prima = dati.get()
  const nuova = f(prima.serie[id])
  if (nuova === prima.serie[id]) return
  dati.set({ ...prima, serie: { ...prima.serie, [id]: nuova } })
  // nell'app vera l'annullamento passerà dalle regole di dominio/, qui basta rimettere i dati di prima
  if (testo) messaggio.set({ testo, annulla: () => dati.set(prima) })
}
