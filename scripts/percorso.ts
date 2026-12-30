// Quanto controllare prima di pubblicare, in base ai file cambiati rispetto alla versione online.
// Lo usano `npm run pubblica` e GitHub, che lo esegue da solo e legge il risultato.
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/**
 * - `niente`: l'app è identica, non si pubblica
 * - `rapida`: si pubblica dopo i controlli veloci, le prove nel browser finiscono dopo
 * - `completa`: si pubblica solo se passano tutte le prove
 */
export type Percorso = 'niente' | 'rapida' | 'completa'

const FUORI_DALL_APP = /^(test\/|scripts\/|[^/]+\.md$|playwright\.config\.ts$)/
const PAGINE = /^src\/(app|shared|features)\/.+\.(css|tsx?)$/
/** Chi importa da `services` legge, salva o sincronizza i dati, oppure aggiorna l'app. */
const USA_I_SERVIZI = /\/services\//

/** `testi` dà il file com'era e com'è, per chi c'era. Un file che non si riconosce vuole il percorso completo. */
export function percorso(file: string[], testi: (file: string) => string[]): Percorso {
  const app = file.filter((f) => !FUORI_DALL_APP.test(f))
  if (!app.length) return 'niente'
  return app.every((f) => PAGINE.test(f) && !testi(f).some((t) => USA_I_SERVIZI.test(t))) ? 'rapida' : 'completa'
}

const git = (...a: string[]) =>
  execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] })

/** Il commit online: l'ultimo pubblicato con successo. Un tentativo fallito o annullato non conta. */
async function online() {
  const chiedi = async (u: string) => {
    const r = await fetch(u, {
      headers: process.env.GH_TOKEN ? { authorization: 'Bearer ' + process.env.GH_TOKEN } : {},
      signal: AbortSignal.timeout(10_000),
    })
    if (!r.ok) throw new Error('GitHub risponde ' + r.status)
    return r.json()
  }
  const lista: { sha: string; statuses_url: string }[] = await chiedi(
    'https://api.github.com/repos/HL99s/libreria/deployments?environment=github-pages&per_page=10',
  )
  for (const d of lista) if ((await chiedi(d.statuses_url + '?per_page=1'))[0]?.state === 'success') return d.sha
  throw new Error('non trovo una versione pubblicata')
}

/** Confronta HEAD con la versione online. Se qualcosa non torna, percorso completo. */
export async function percorsoDiAdesso(): Promise<{ scelta: Percorso; file: string[]; motivo?: string }> {
  try {
    const base = await online()
    git('merge-base', '--is-ancestor', base, 'HEAD')
    const file = git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD').split('\0').filter(Boolean)
    const testo = (versione: string, f: string) => {
      const c = git('ls-tree', '--name-only', versione, '--', f) && git('show', `${versione}:${f}`)
      return c ? [c] : []
    }
    return { scelta: percorso(file, (f) => [...testo(base, f), ...testo('HEAD', f)]), file }
  } catch (e) {
    return { scelta: 'completa', file: [], motivo: 'Non riesco a confrontare con la versione online: ' + e }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // avviato a mano da GitHub: si vuole pubblicare comunque
  const r =
    process.env.GITHUB_EVENT_NAME === 'workflow_dispatch'
      ? { scelta: 'completa' as const, file: [], motivo: 'Avviato a mano.' }
      : await percorsoDiAdesso()
  console.log([`Percorso: ${r.scelta}`, r.motivo, ...r.file.map((f) => '  ' + f)].filter(Boolean).join('\n'))
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `scelta=${r.scelta}\n`)
}
