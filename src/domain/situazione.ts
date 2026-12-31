import { completa, copie, extraContati, mancanti, possedute, regolari } from './serie'
import { alNumero, inTesto } from './testi'
import type { Serie } from './tipi'

const quanti = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`

/** "1, 3, 5" -> "1, 3 e 5" */
export const conE = (elenco: string) => elenco.replace(/, (?=[^,]*$)/, ' e ')

function mancano(numeri: number[]) {
  if (!numeri.length) return ''
  if (numeri.length === 1) return ` (manca ${alNumero(numeri[0]).replace('al ', 'il ').replace("all'", "l'")})`
  const gruppi = inTesto(numeri)
  if (gruppi.split(', ').length > 3) return ` (mancano ${numeri.length} numeri)`
  return ` (mancano ${conE(gruppi)})`
}

/** Quante edizioni speciali ed extra ci sono nel totale, anche quando sono l'unica copia di un volume. */
function diCui(totale: number, speciali: number, extra: number) {
  if (extra === totale) return '(solo extra)'
  if (speciali === totale) return totale === 1 ? '(in edizione speciale)' : '(tutti in edizione speciale)'
  const parti = [speciali && quanti(speciali, 'edizione speciale', 'edizioni speciali'), extra && `${extra} extra`]
  return speciali || extra ? `(di cui ${parti.filter(Boolean).join(' e ')})` : ''
}

export interface Situazione {
  /** Lo stesso totale della copertina. */
  totale: string
  /** Da cosa è composto; vuoto se sono tutti regular. */
  diCui: string
  /** Quali numeri, e quanti sono se il totale conta anche doppioni o extra; vuoto se non aggiunge nulla. */
  numeri: string
}

/** Cosa si ha di una serie, in parole. */
export function situazione(s: Serie): Situazione {
  const n = copie(s)
  if (!n) return { totale: 'Non hai ancora nessun volume', diCui: '', numeri: '' }
  const numeri = possedute(s)
  const extra = extraContati(s).length
  const composto = diCui(n, n - extra - regolari(s).length, extra)
  const saltati = mancanti(s)
  const tutti = completa(s) && !saltati.length
  const primo = numeri[0]
  const da = (totale: string, quali = '') => ({ totale, diCui: composto, numeri: quali })

  // un numero solo, in una copia sola
  if (n === 1 && primo)
    return da(tutti ? 'Hai il volume unico' : primo === 1 ? 'Hai 1 volume' : `Hai solo il volume ${primo}`)
  if (tutti && n === numeri.length) return da(`Hai tutti e ${n} i volumi`)

  const totale = `Hai ${quanti(n, 'volume', 'volumi')}`
  if (!primo) return da(totale)
  if (numeri.length === 1) return da(totale, tutti ? 'Volume unico' : `Volume ${primo}`)
  const quali = `${alNumero(primo)} ${alNumero(numeri.at(-1)!)}${mancano(saltati)}`
  // qui, se sono tutti, il totale è sempre più alto dei numeri
  return da(
    totale,
    n === numeri.length ? `D${quali}` : `${numeri.length} volumi diversi, ${tutti ? 'tutti ' : ''}d${quali}`,
  )
}
