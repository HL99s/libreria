// Controllo di una copia della cronologia, prima di eliminare quelle vecchie.
import { execFileSync } from 'node:child_process'

/**
 * La cronologia si può davvero recuperare, fino al commit `sha`? `git bundle verify` guarda solo l'intestazione: accetta
 * anche un file troncato. Qui la si clona in `prova`, una cartella che non deve esistere.
 */
export function cronologiaBuona(bundle: string, sha: string, prova: string) {
  try {
    execFileSync('git', ['clone', '-q', '--bare', bundle, prova], { stdio: 'pipe' })
    return execFileSync('git', ['-C', prova, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: 'pipe' }).startsWith(sha)
  } catch {
    return false
  }
}
