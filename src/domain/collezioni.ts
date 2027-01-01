// Le quattro collezioni e i file in cui stanno su GitHub. Sul dispositivo i dati sono insieme.
import type { Dati, Oggetto, Serie, TipoOggetto } from './tipi'
import { tipoDi, type Tipo } from './tipoSerie'
import { oggettoLeggibile, serieLeggibile, voce } from './voci'

export type Collezione = Tipo | TipoOggetto

/** `a` è l'indirizzo della pagina. Le copertine di ognuna stanno in `copertine/` più il suo codice. */
export const COLLEZIONI: Record<Collezione, { nome: string; a: string; file: string }> = {
  manga: { nome: 'Manga', a: '/', file: 'dati/manga.json' },
  novel: { nome: 'Light novel', a: '/novel', file: 'dati/novel.json' },
  funko: { nome: 'Funko Pop', a: '/funko', file: 'dati/funko.json' },
  lego: { nome: 'LEGO', a: '/lego', file: 'dati/lego.json' },
}
export const NOMI_COLLEZIONI = Object.keys(COLLEZIONI) as Collezione[]
export const diSerie = (c: Collezione): c is Tipo => c === 'manga' || c === 'novel'

/** Ciò che c'è in un file: `serie` o `oggetti`. */
export type Archivio = Pick<Dati, 'versione'> & {
  serie?: Record<string, Serie>
  oggetti?: Record<string, Oggetto>
  /** Esportato dalla demo: non deve entrare nella collezione vera. */
  demo?: true
}

const scegli = <T>(voci: Record<string, T> = {}, vale: (v: T) => boolean) =>
  Object.fromEntries(Object.entries(voci).filter(([, v]) => vale(v)))

/** La parte dei dati che va nel file di una collezione. */
export const parte = (d: Dati, c: Collezione): Archivio =>
  diSerie(c)
    ? { versione: 1, serie: scegli(d.serie, (s) => tipoDi(s) === c) }
    : { versione: 1, oggetti: scegli(d.oggetti, (o) => o.tipo === c) }

export const codici = (a?: Archivio) => Object.keys(a?.serie || a?.oggetti || {})
/** Il contenuto di un file, se è del tipo giusto e se l'app può aprire ogni sua voce. */
export function daFile(x: unknown, c: Collezione): Archivio | undefined {
  const a = x as Archivio | null
  const voci = diSerie(c) ? a?.serie : a?.oggetti
  const leggibile = diSerie(c) ? serieLeggibile : oggettoLeggibile
  return voce(voci) && Object.values(voci).every(leggibile)
    ? { versione: 1, [diSerie(c) ? 'serie' : 'oggetti']: voci }
    : undefined
}
