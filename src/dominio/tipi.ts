/** [1 = sì, 0 = no; momento della modifica]. Il momento serve a unire le modifiche fatte su dispositivi diversi. */
export type Segno = [0 | 1, number]
export type Mappa = Record<string, Segno>

export interface Serie {
  titolo: string
  /** Altri titoli, solo per la ricerca. */
  altri?: string
  editore?: string
  /** AAAA-MM-GG */
  aggiunta?: string
  /** Nome del file in copertine/ nel repository dei dati. */
  cop?: string
  /** La copertina è quella dell'edizione originale, da sostituire. */
  copOr?: boolean
  /** Volumi usciti e data del prossimo: non si usano più, ma le versioni precedenti dell'app li vogliono. */
  usciti: number
  prossima: string
  /** Completa: lo segna l'utente. */
  conclusa: boolean
  /** L'utente la segue: i volumi saltati vanno da soli in "Da comprare". */
  segui?: boolean
  eliminata: boolean
  t: number
  /** Volumi in edizione regular: {numero: segno}. */
  vol: Mappa
  /** Altre edizioni: {"numero|etichetta": segno}. Senza numero sono gli extra (fanbook, artbook...). */
  ed?: Mappa
  /** Edizioni da comprare, scritte come in `ed`. */
  cerca?: Mappa
}

export interface Dati {
  versione: 1
  serie: Record<string, Serie>
}

/** Codice della serie e serie. */
export type Voce = [string, Serie]
export type NomeMappa = 'vol' | 'ed' | 'cerca'
export const MAPPE: NomeMappa[] = ['vol', 'ed', 'cerca']
export const REGULAR = 'Regular'
/** Quelle proposte con un tocco; le altre si scrivono. */
export const EDIZIONI_COMUNI = [REGULAR, 'Variant', 'Limited', 'Deluxe', 'Box']
