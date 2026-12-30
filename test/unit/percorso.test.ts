// Quando si può pubblicare senza aspettare le prove: vedi scripts/percorso.ts.
import { expect, it } from 'vitest'
import { percorso, type Percorso } from '../../scripts/percorso'

const pagina = "import { Text } from '@mantine/core'"
const conDati = "import { cambia } from '../../services/modifiche'"

const CASI: [Percorso, string, Record<string, string[]>][] = [
  [
    'niente',
    'documentazione, prove e comandi',
    { 'README.md': [], 'test/unit/serie.test.ts': [], 'test/browser/barra.spec.ts': [], 'scripts/copia.ts': [] },
  ],
  ['rapida', 'aspetto e pagine', { 'src/app/tema.css': [''], 'src/features/x/Pagina.tsx': [pagina, pagina] }],
  ['rapida', 'pagine e prove insieme', { 'src/shared/X.tsx': [pagina], 'test/browser/x.spec.ts': [conDati] }],
  ['completa', 'una pagina che salva', { 'src/app/tema.css': [''], 'src/features/x/azioni.ts': [conDati] }],
  ['completa', 'una pagina che prima salvava', { 'src/features/x/Pagina.tsx': [conDati, pagina] }],
  ['completa', 'dati', { 'src/domain/serie.ts': [''], 'README.md': [] }],
  ['completa', 'sincronizzazione', { 'src/services/github.ts': [''] }],
  ['completa', 'aggiornamenti', { 'src/sw.js': [''] }],
  ['completa', 'librerie', { 'package-lock.json': [''] }],
  ['completa', 'pubblicazione', { '.github/workflows/x.yml': [''] }],
  ['completa', 'un file sconosciuto', { 'src/nuovo/x.ts': [''] }],
]

for (const [scelta, nome, file] of CASI)
  it(`percorso: ${nome}`, () => {
    expect(percorso(Object.keys(file), (f) => file[f])).toBe(scelta)
  })
