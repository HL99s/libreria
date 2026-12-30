// Quando si può pubblicare senza aspettare le prove: vedi script/percorso.ts.
import { expect, test } from '@playwright/test'
import { percorso, type Percorso } from '../script/percorso'

const pagina = "import { Text } from '@mantine/core'"
const conDati = "import { cambia } from '../../servizi/modifiche'"

const CASI: [Percorso, string, Record<string, string[]>][] = [
  ['niente', 'documentazione, prove e comandi', { 'README.md': [], 'prove/barra.spec.ts': [], 'script/copia.ts': [] }],
  ['rapida', 'aspetto e pagine', { 'src/app/tema.css': [''], 'src/funzioni/x/Pagina.tsx': [pagina, pagina] }],
  ['rapida', 'pagine e prove insieme', { 'src/comuni/X.tsx': [pagina], 'prove/x.spec.ts': [conDati] }],
  ['completa', 'una pagina che salva', { 'src/app/tema.css': [''], 'src/funzioni/x/azioni.ts': [conDati] }],
  ['completa', 'una pagina che prima salvava', { 'src/funzioni/x/Pagina.tsx': [conDati, pagina] }],
  ['completa', 'dati', { 'src/dominio/serie.ts': [''], 'README.md': [] }],
  ['completa', 'sincronizzazione', { 'src/servizi/github.ts': [''] }],
  ['completa', 'aggiornamenti', { 'src/sw.js': [''] }],
  ['completa', 'librerie', { 'package-lock.json': [''] }],
  ['completa', 'pubblicazione', { '.github/workflows/x.yml': [''] }],
  ['completa', 'un file sconosciuto', { 'src/nuovo/x.ts': [''] }],
]

for (const [scelta, nome, file] of CASI)
  test(`percorso: ${nome}`, () => {
    test.skip(test.info().project.name !== 'pc', 'non usa il browser')
    expect(percorso(Object.keys(file), (f) => file[f])).toBe(scelta)
  })
