// Una copia della collezione in un file .zip, con le stesse cartelle di `npm run copia`.
import { copertineDi, fileDati } from '../domain/esportazione'
import type { Dati } from '../domain/tipi'
import { zip, type FileZip } from '../domain/zip'
import { inDemo } from '../demo/barriera'
import { leggiCopertina } from './copertine'

export interface Copia {
  file: File
  /** Quante foto non si sono potute leggere, per esempio senza rete. */
  mancanti: number
}

/** Le foto già sul dispositivo non si riscaricano. `avanza` riceve quante ne sono passate. */
export async function preparaCopia(d: Dati, foto: boolean, avanza: (n: number) => void, fermo: AbortSignal) {
  const adesso = new Date()
  const file: FileZip[] = fileDati(d, inDemo).map(([nome, t]) => [nome, new TextEncoder().encode(t)])
  const coda = foto ? copertineDi(d) : []
  let mancanti = 0
  let fatte = 0
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      for (let x = coda.shift(); x && !fermo.aborted; x = coda.shift()) {
        const blob = await leggiCopertina(...x).catch(() => undefined)
        if (blob) file.push([`copertine/${x[0]}/${x[1]}`, new Uint8Array(await blob.arrayBuffer())])
        else mancanti++
        avanza(++fatte)
      }
    }),
  )
  const nome = `libreria-${inDemo ? 'demo-' : ''}${adesso.toLocaleDateString('sv')}.zip`
  return { file: new File(zip(file, adesso), nome, { type: 'application/zip' }), mancanti } satisfies Copia
}

/**
 * Sul telefono apre "Condividi", da cui si salva in File: nell'app installata su iPhone un download normale non è
 * affidabile. `false` se non è stato salvato: annullato, o passato troppo tempo dal tocco e ne serve un altro.
 */
export async function consegna(file: File) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch {
      return false
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  return true
}
