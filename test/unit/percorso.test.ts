// Quando c'è qualcosa da pubblicare: vedi scripts/percorso.ts.
import { expect, it, vi } from 'vitest'
import { percorso, percorsoDiAdesso, type Percorso } from '../../scripts/percorso'
import { cartella, git, invia, scrivi } from './repository'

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

it('rieseguire un giro vecchio non rimette online la versione di allora', async () => {
  const repo = cartella()
  git(repo, ['init', '-q'])
  const commit = ['uno', 'due', 'tre'].map((testo) => {
    scrivi(repo, { 'src/x.ts': testo })
    invia(repo)
    return git(repo, ['rev-parse', 'HEAD'])
  })
  git(repo, ['checkout', '-q', commit[1]])
  vi.stubEnv('GIT_DIR', repo + '/.git')
  const scelta = async (online: string) => {
    vi.stubGlobal('fetch', async (u: string) =>
      Response.json(
        u.includes('/deployments?') ? [{ sha: online, statuses_url: 'https://x/' }] : [{ state: 'success' }],
      ),
    )
    return (await percorsoDiAdesso()).scelta
  }
  try {
    expect(await scelta(commit[2])).toBe('niente')
    expect(await scelta(commit[1])).toBe('niente')
    expect(await scelta(commit[0])).toBe('completa')
    // cronologia rifatta
    expect(await scelta('0'.repeat(40))).toBe('completa')
  } finally {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
}, 30_000)
