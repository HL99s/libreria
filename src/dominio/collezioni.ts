// Le quattro collezioni e i file in cui stanno su GitHub. Sul dispositivo i dati sono insieme.
import { conEdizione } from './oggetti'
import type { Dati, Oggetto, Serie, TipoOggetto } from './tipi'
import { tipoDi, type Tipo } from './tipo'

export type Collezione = Tipo | TipoOggetto

/** `a` è l'indirizzo della pagina. */
export const COLLEZIONI: Record<Collezione, { nome: string; a: string; file: string }> = {
  // il nome del file è quello di quando c'era una collezione sola: i dispositivi non aggiornati leggono solo questo
  manga: { nome: 'Manga', a: '/', file: 'collezione.json' },
  novel: { nome: 'Light novel', a: '/novel', file: 'novel.json' },
  funko: { nome: 'Funko Pop', a: '/funko', file: 'funko.json' },
  lego: { nome: 'LEGO', a: '/lego', file: 'lego.json' },
}
export const NOMI_COLLEZIONI = Object.keys(COLLEZIONI) as Collezione[]
export const diSerie = (c: Collezione): c is Tipo => c === 'manga' || c === 'novel'

/** Ciò che c'è in un file: `serie` o `oggetti`. */
export type Archivio = Pick<Dati, 'versione'> & { serie?: Record<string, Serie>; oggetti?: Record<string, Oggetto> }

const scegli = <T>(voci: Record<string, T> = {}, vale: (v: T) => boolean) =>
  Object.fromEntries(Object.entries(voci).filter(([, v]) => vale(v)))

/** La parte dei dati che va nel file di una collezione. */
export const parte = (d: Dati, c: Collezione): Archivio =>
  diSerie(c)
    ? { versione: 1, serie: scegli(d.serie, (s) => tipoDi(s) === c) }
    : { versione: 1, oggetti: scegli(d.oggetti, (o) => o.tipo === c) }

export const codici = (a?: Archivio) => Object.keys(a?.serie || a?.oggetti || {})
/** Il contenuto di un file, se è del tipo giusto. */
export function daFile(x: unknown, c: Collezione): Archivio | undefined {
  const a = x as Archivio | null
  const voci = diSerie(c) ? a?.serie : a?.oggetti
  if (!voci || typeof voci !== 'object') return
  return diSerie(c) ? { versione: 1, serie: a!.serie } : { versione: 1, oggetti: conEdizione(a!.oggetti!) }
}
