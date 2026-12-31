import { codici, COLLEZIONI, NOMI_COLLEZIONI, parte, type Collezione } from './collezioni'
import { elencoOggetti } from './oggetti'
import { elenco } from './serie'
import type { Dati } from './tipi'
import { tipoDi } from './tipoSerie'
import { testo } from './unione'

/** Le copertine in uso, con la collezione in cui si trovano. */
export const copertineDi = (d: Dati): [Collezione, string][] =>
  [
    ...elenco(d).map(([, s]) => [tipoDi(s), s.cop] as const),
    ...elencoOggetti(d).map(([, o]) => [o.tipo, o.cop] as const),
  ].filter((x): x is [Collezione, string] => !!x[1])

/**
 * I file dei dati come su GitHub, eliminati compresi, così una copia esportata si può usare con `npm run ripristina`.
 * Una collezione vuota non ha il suo file: da uno vuoto il ripristino la eliminerebbe tutta.
 * Quelli della demo sono segnati, così non si possono importare né ripristinare nella collezione vera.
 */
export const fileDati = (d: Dati, demo = false): [string, string][] =>
  NOMI_COLLEZIONI.map((c) => [COLLEZIONI[c].file, parte(d, c)] as const)
    .filter(([, p]) => codici(p).length)
    .map(([nome, p]) => [nome, testo(demo ? { ...p, demo } : p) + '\n'])
