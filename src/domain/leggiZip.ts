// Legge un .zip, anche ricompresso da iPhone, Mac o Windows.
import { crc32, type FileZip } from './zip'

const FINE = 0x06054b50
const INDICE = 0x02014b50
const LOCALE = 0x04034b50

async function estrai(b: Uint8Array<ArrayBuffer>, massimo: number) {
  const parti: Uint8Array[] = []
  let n = 0
  const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  for (let x = await r.read(); !x.done; x = await r.read()) {
    n += x.value.length
    if (n > massimo) {
      void r.cancel()
      throw new Error('più grande di quanto dichiarato')
    }
    parti.push(x.value)
  }
  return new Uint8Array(await new Blob(parti as BlobPart[]).arrayBuffer())
}

/** `vale` sceglie quali file estrarre, dal nome e dalla misura. Se qualcosa non torna lancia un errore. */
export async function leggiZip(b: Uint8Array<ArrayBuffer>, vale: (nome: string, misura: number) => boolean) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  // dopo la fine può esserci un commento, fino a 65535 byte
  let f = b.length - 22
  while (f >= 0 && f >= b.length - 65557 && v.getUint32(f, true) !== FINE) f--
  if (f < 0 || v.getUint32(f, true) !== FINE) throw new Error('non è un .zip')
  let i = v.getUint32(f + 16, true)
  const file: FileZip[] = []
  for (let k = v.getUint16(f + 10, true); k; k--) {
    if (v.getUint32(i, true) !== INDICE) throw new Error('indice rovinato')
    const [segni, modo] = [v.getUint16(i + 8, true), v.getUint16(i + 10, true)]
    const controllo = v.getUint32(i + 16, true)
    const [stretto, misura] = [v.getUint32(i + 20, true), v.getUint32(i + 24, true)]
    const n = v.getUint16(i + 28, true)
    const nome = new TextDecoder().decode(b.subarray(i + 46, i + 46 + n)).replaceAll('\\', '/')
    const qui = v.getUint32(i + 42, true)
    i += 46 + n + v.getUint16(i + 30, true) + v.getUint16(i + 32, true)
    if (nome.endsWith('/') || !vale(nome, misura)) continue
    if (v.getUint32(qui, true) !== LOCALE || segni & 1 || (modo && modo !== 8))
      throw new Error('non leggibile: ' + nome)
    const da = qui + 30 + v.getUint16(qui + 26, true) + v.getUint16(qui + 28, true)
    const dentro = b.slice(da, da + stretto)
    const intero = modo ? await estrai(dentro, misura) : dentro
    if (intero.length !== misura || crc32(intero) !== controllo) throw new Error('rovinato: ' + nome)
    file.push([nome, intero])
  }
  return file
}
