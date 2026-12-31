// Un file .zip senza compressione: le foto sono già compresse e i dati sono piccoli.

const TABELLA = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})
export function crc32(byte: Uint8Array) {
  let c = 0xffffffff
  for (const b of byte) c = TABELLA[(c ^ b) & 255] ^ (c >>> 8)
  return ~c >>> 0
}

/** Numeri uno dopo l'altro, dal byte meno importante: [valore, quanti byte]. */
function numeri(...valori: [number, 2 | 4][]) {
  const v = new DataView(new ArrayBuffer(valori.reduce((a, [, n]) => a + n, 0)))
  let i = 0
  for (const [x, n] of valori) {
    if (n === 2) v.setUint16(i, x, true)
    else v.setUint32(i, x, true)
    i += n
  }
  return new Uint8Array(v.buffer)
}

export type FileZip = [nome: string, contenuto: Uint8Array<ArrayBuffer>]

/** Le parti del file, da mettere in fila. */
export function zip(file: FileZip[], quando: Date): Uint8Array<ArrayBuffer>[] {
  const ora = (quando.getHours() << 11) | (quando.getMinutes() << 5) | (quando.getSeconds() >> 1)
  const giorno = ((quando.getFullYear() - 1980) << 9) | ((quando.getMonth() + 1) << 5) | quando.getDate()
  const parti: Uint8Array<ArrayBuffer>[] = []
  const indice: Uint8Array<ArrayBuffer>[] = []
  const lunghezza = (l: Uint8Array[]) => l.reduce((a, x) => a + x.length, 0)
  let inizio = 0
  for (const [nome, contenuto] of file) {
    const n = new TextEncoder().encode(nome)
    // versione, nomi in UTF-8, nessuna compressione, data, controllo, misure, lunghezza del nome, campi extra
    const comune: [number, 2 | 4][] = [
      [20, 2],
      [0x0800, 2],
      [0, 2],
      [ora, 2],
      [giorno, 2],
      [crc32(contenuto), 4],
      [contenuto.length, 4],
      [contenuto.length, 4],
      [n.length, 2],
      [0, 2],
    ]
    parti.push(numeri([0x04034b50, 4], ...comune), n, contenuto)
    // in più: commento, disco, attributi e posizione
    indice.push(numeri([0x02014b50, 4], [20, 2], ...comune, [0, 2], [0, 2], [0, 2], [0, 4], [inizio, 4]), n)
    inizio += 30 + n.length + contenuto.length
  }
  const fine = numeri(
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [file.length, 2],
    [file.length, 2],
    [lunghezza(indice), 4],
    [inizio, 4],
    [0, 2],
  )
  return [...parti, ...indice, fine]
}
