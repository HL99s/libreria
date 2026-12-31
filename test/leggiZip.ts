/** Legge un .zip senza compressione partendo dal suo indice, come fanno i programmi che li aprono. */
export function leggiZip(b: Buffer) {
  const fine = b.length - 22
  if (b.readUInt32LE(fine) !== 0x06054b50) throw new Error('fine del file .zip non valida')
  let i = b.readUInt32LE(fine + 16)
  return Array.from({ length: b.readUInt16LE(fine + 10) }, () => {
    if (b.readUInt32LE(i) !== 0x02014b50) throw new Error('indice non valido')
    const lungo = b.readUInt32LE(i + 24)
    const n = b.readUInt16LE(i + 28)
    const nome = b.toString('utf8', i + 46, i + 46 + n)
    const qui = b.readUInt32LE(i + 42)
    if (b.readUInt32LE(qui) !== 0x04034b50) throw new Error('posizione non valida')
    const da = qui + 30 + b.readUInt16LE(qui + 26)
    const x = { nome, controllo: b.readUInt32LE(i + 16), contenuto: b.subarray(da, da + lungo) }
    i += 46 + n
    return x
  })
}
