// Rilegge una copia della collezione creata da `esporta.ts`. Solo senza GitHub: vedi `sostituisciTutto`.
import { inDemo } from '../demo/barriera'
import type { Archivio } from '../domain/collezioni'
import { copertineDi } from '../domain/esportazione'
import { daArchivi, FileNonValido, leggiArchivio, sostituisci } from '../domain/importazione'
import { leggiZip } from '../domain/leggiZip'
import type { Dati } from '../domain/tipi'
import { conservaCopertina, togliCopertina } from './copertine'
import { sostituisciTutto } from './modifiche'

/** Una collezione grande con le foto è di qualche decina di MB. Di più il telefono potrebbe non reggerlo. */
const MASSIMO = 300e6
const DATI = /(?:^|\/)dati\/[^/]+\.json$/i
const FOTO = /(?:^|\/)copertine\/[^/]+\/([^/]+)$/
/** Aggiunti dal Mac quando si ricomprime una cartella. */
const DEL_MAC = /(?:^|\/)(?:__MACOSX\/|\._)/

export async function leggiCopia(f: File) {
  const troppo = new FileNonValido('Il file è troppo grande.')
  if (f.size > MASSIMO) throw troppo
  let resto = MASSIMO
  const dentro = await f
    .arrayBuffer()
    .then((b) =>
      leggiZip(new Uint8Array(b), (nome, misura) => {
        if (DEL_MAC.test(nome) || !(DATI.test(nome) || FOTO.test(nome))) return false
        resto -= misura
        if (resto < 0) throw troppo
        return true
      }),
    )
    .catch((e) => {
      throw e === troppo ? e : new FileNonValido('Non riesco a leggere questo file: non è un .zip o è rovinato.')
    })

  const archivi: Archivio[] = []
  const foto = new Map<string, Uint8Array<ArrayBuffer>>()
  for (const [nome, byte] of dentro) {
    const cop = FOTO.exec(nome)?.[1]
    if (cop) foto.set(cop, byte)
    else {
      const a = leggiArchivio(new TextDecoder().decode(byte))
      if (a) archivi.push(a)
    }
  }
  if (!inDemo && archivi.some((a) => a.demo))
    throw new FileNonValido('Questo file viene dalla demo: contiene dati inventati e si importa solo lì.')
  const { dati, presenti } = daArchivi(archivi)
  if (!presenti.length) throw new FileNonValido("In questo file non c'è una collezione esportata da Libreria.")
  const usate = new Set(copertineDi(dati).map(([, c]) => c))
  for (const c of foto.keys()) if (!usate.has(c)) foto.delete(c)
  return { dati, presenti, foto, senzaFoto: usate.size - foto.size }
}
export type CopiaLetta = Awaited<ReturnType<typeof leggiCopia>>

/** Restituisce la collezione di prima. Se non ci sta o la si ferma, non cambia nulla e lancia un errore. */
export async function importa(c: CopiaLetta, fermo: AbortSignal): Promise<Dati> {
  const aggiunte: string[] = []
  try {
    // prima dei dati: appena compaiono, la pagina le cerca
    for (const [nome, byte] of c.foto) {
      if (await conservaCopertina(nome, new Blob([byte], { type: 'image/jpeg' }))) aggiunte.push(nome)
      fermo.throwIfAborted()
    }
    return sostituisciTutto((d) => sostituisci(d, c.dati, c.presenti))
  } catch (e) {
    await Promise.all(aggiunte.map(togliCopertina)).catch(() => {})
    throw e
  }
}

/** Annulla `importa`. */
export const rimetti = (prima: Dati) => void sostituisciTutto((d) => sostituisci(d, prima))
