// Quando c'è qualcosa da pubblicare: vedi scripts/percorso.ts.
import { expect, it } from 'vitest'
import { percorso, type Percorso } from '../../scripts/percorso'

const CASI: [Percorso, string, string[]][] = [
  [
    'niente',
    'documentazione, prove e comandi',
    ['README.md', 'test/unit/serie.test.ts', 'test/browser/barra.spec.ts', 'scripts/copia.ts'],
  ],
  // anche solo l'aspetto aspetta tutte le prove: quelle con il motore dell'iPhone girano solo su GitHub
  ['completa', 'aspetto', ['src/app/tema.css']],
  ['completa', 'pagine e prove insieme', ['src/shared/X.tsx', 'test/browser/x.spec.ts']],
  ['completa', 'dati', ['src/domain/serie.ts', 'README.md']],
  ['completa', 'librerie', ['package-lock.json']],
  ['completa', 'pubblicazione', ['.github/workflows/x.yml']],
  ['completa', 'un file sconosciuto', ['src/nuovo/x.ts']],
]

for (const [scelta, nome, file] of CASI)
  it(`percorso: ${nome}`, () => {
    expect(percorso(file)).toBe(scelta)
  })
