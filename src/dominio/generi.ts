// Genere e target delle serie. Gli elenchi sono fissi: a mano si finirebbe per scrivere lo stesso genere in più modi.

export const GENERI = [
  'Azione',
  'Avventura',
  'Commedia',
  'Drammatico',
  'Ecchi',
  'Fantascienza',
  'Fantasy',
  'Harem',
  'Horror',
  'Isekai',
  'Mistero e thriller',
  'Musica e spettacolo',
  'Romantico',
  'Scolastico',
  'Slice of life',
  'Soprannaturale',
  'Sport',
  'Storico',
  'Time travel',
]
/** A chi è rivolta la rivista in cui è uscita: le light novel di solito non ce l'hanno. */
export const TARGET = ['Shonen', 'Shojo', 'Seinen', 'Josei']
/** Di più non aiutano a scegliere cosa leggere. */
export const MASSIMO_GENERI = 5

/** Sempre nello stesso ordine, qualunque sia quello in cui si toccano. Quelli fuori dall'elenco restano. */
export const inOrdine = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'it'))
