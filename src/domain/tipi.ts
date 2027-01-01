/**
 * [1 = sì, 0 = no; momento della modifica; momento in cui è entrato, solo se diverso].
 * Il secondo serve a unire le modifiche fatte su dispositivi diversi, quindi è sempre quello vero.
 * Il terzo c'è solo dopo un "Annulla" o un cambio di nome: è la data da mostrare.
 */
export type Segno = [0 | 1, number, number?]
export type Mappa = Record<string, Segno>

export interface Serie {
  titolo: string
  /** Altri titoli, solo per la ricerca. */
  altri?: string
  editore?: string
  /** Shonen, shojo, seinen o josei: vedi `generi.ts`. */
  target?: string
  /** In ordine alfabetico. */
  generi?: string[]
  /** AAAA-MM-GG */
  aggiunta?: string
  /** Nome del file, nella cartella delle copertine della sua collezione. */
  cop?: string
  /** La copertina è quella dell'edizione originale, da sostituire. */
  copOr?: boolean
  /** Completa: lo segna l'utente. */
  conclusa: boolean
  /** L'utente la segue: i volumi saltati vanno da soli in "Da comprare". */
  segui?: boolean
  eliminata: boolean
  t: number
  /** Volumi in edizione regular: {numero: segno}. Il numero può essere un mezzo: "4.5". */
  vol: Mappa
  /** Altre edizioni: {"numero|etichetta": segno}. Senza numero sono gli extra (fanbook, artbook...). */
  ed?: Mappa
  /** Edizioni da comprare, scritte come in `ed`. */
  cerca?: Mappa
}

export type TipoOggetto = 'funko' | 'lego'
/** Un Funko Pop o un set LEGO. */
export interface Oggetto {
  tipo: TipoOggetto
  nome: string
  /** Quello sulla scatola, com'è scritto: può iniziare con 0. */
  numero?: string
  /** Serie o film del Funko, tema del set LEGO. */
  gruppo?: string
  /** Solo Funko: Chase, Glow in the dark... */
  edizione?: string
  /** Solo LEGO. */
  pezzi?: number
  note?: string
  /** AAAA-MM-GG; manca se non si sa. */
  aggiunta?: string
  /** Nome del file, nella cartella delle copertine della sua collezione. */
  cop?: string
  /** Da comprare: non si possiede ancora. */
  cercato?: boolean
  eliminato: boolean
  t: number
}

/** Tutto ciò che c'è sul dispositivo; su GitHub è diviso in un file per collezione, vedi `collezioni.ts`. */
export interface Dati {
  versione: 1
  serie: Record<string, Serie>
  /** Assente se non ce ne sono. */
  oggetti?: Record<string, Oggetto>
}

/** Codice della serie e serie. */
export type Voce = [string, Serie]
export type NomeMappa = 'vol' | 'ed' | 'cerca'
export const MAPPE: NomeMappa[] = ['vol', 'ed', 'cerca']
export const REGULAR = 'Regular'
/** Quelle proposte con un tocco; le altre si scrivono. Un box non è un'edizione di un volume: è un extra. */
export const EDIZIONI_COMUNI = [REGULAR, 'Variant', 'Limited', 'Deluxe']
