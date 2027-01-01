import { describe, expect, it } from 'vitest'
import { collezioneDemo } from '../../src/demo/dati'
import { copertineDi, fileDati } from '../../src/domain/esportazione'
import { GENERI, TARGET } from '../../src/domain/generi'
import { leggiArchivio } from '../../src/domain/importazione'
import { completa, daComprare, elenco } from '../../src/domain/serie'

describe('dati della demo', () => {
  const d = collezioneDemo()
  const serie = elenco(d).map(([, s]) => s)
  it('sono validi, in tutte e quattro le collezioni', () => {
    const file = fileDati(d)
    expect(file).toHaveLength(4)
    for (const [, t] of file) expect(leggiArchivio(t)).toBeDefined()
    for (const s of serie) {
      for (const g of s.generi || []) expect(GENERI).toContain(g)
      if (s.target) expect(TARGET).toContain(s.target)
    }
  })
  it('coprono i casi da provare', () => {
    expect(serie.some(completa)).toBe(true)
    expect(serie.some((s) => s.copOr)).toBe(true)
    expect(serie.filter((s) => daComprare(s).length).length).toBeGreaterThan(2)
    for (const tipo of ['funko', 'lego'])
      expect(Object.values(d.oggetti!).some((o) => o.tipo === tipo && o.cercato)).toBe(true)
    const foto = copertineDi(d).length
    expect(foto).toBeGreaterThan(0)
    expect(foto).toBeLessThan(serie.length + Object.keys(d.oggetti!).length)
  })
  it('niente è nel futuro', () => {
    for (const s of serie)
      for (const [, t] of Object.values({ ...s.vol, ...s.ed })) expect(t).toBeLessThanOrEqual(Date.now())
  })
})
