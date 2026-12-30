// npm run pubblica: esegue tutte le prove e, solo se passano, invia i commit a GitHub, che pubblica l'app.
import { execSync, spawnSync } from 'node:child_process'
import { percorsoDiAdesso } from './percorso.ts'

const git = (c: string) => execSync('git ' + c, { encoding: 'utf8' }).trim()
const esegui = (c: string) => execSync(c, { stdio: 'inherit' })
const ferma = (t: string): never => {
  console.error('\n' + t)
  process.exit(1)
}

/**
 * Smart App Control a volte blocca Oxlint, che non ha una firma riconosciuta. Con `--version` non controlla il codice:
 * se si ferma già qui, con quel messaggio, è Windows e non un errore nostro. Ogni altro guasto ferma la pubblicazione.
 */
function oxlintBloccato() {
  const { status, stderr } = spawnSync('npx --no-install oxlint --version', { shell: true, encoding: 'utf8' })
  return status !== 0 && /Application Control policy has blocked/i.test(stderr)
}

if (git('branch --show-current') !== 'main') ferma('Non sei su main: unisci prima il ramo, poi riprova.')
// le prove girano sui file così come sono, ma il push invia solo i commit: devono coincidere
if (git('status --porcelain')) ferma('Ci sono modifiche senza commit. Fai commit, poi riprova.')
try {
  git('fetch -q origin main')
} catch {
  ferma('GitHub non risponde: controlla la rete.')
}
if (+git('rev-list --count HEAD..origin/main'))
  ferma('Su GitHub ci sono modifiche che qui mancano: fai prima git pull.')
if (!+git('rev-list --count origin/main..HEAD')) ferma('Niente da pubblicare: è già tutto su GitHub.')

const { scelta, file, motivo } = await percorsoDiAdesso()
const soloTesti = file.length > 0 && file.every((f) => /^[^/]+\.md$/.test(f))
console.log('Da pubblicare:\n' + git('log --format="  %s" origin/main..HEAD') + '\n')
if (motivo) console.log(motivo + '\n')
try {
  if (soloTesti) esegui('npx --no-install prettier --check .')
  else if (oxlintBloccato()) {
    console.warn('Windows blocca Oxlint: lo esegue GitHub, che non pubblica se trova un errore. Qui faccio il resto.\n')
    for (const c of ['npx --no-install prettier --check .', 'npm test', 'npm run prove']) esegui(c)
  } else esegui('npm run controlla')
} catch {
  ferma('Le prove non passano: non ho pubblicato nulla.')
}
try {
  esegui('git push origin main')
} catch {
  ferma('Prove superate, ma il push non è riuscito.')
}
const ATTESA = {
  niente: "L'app non cambia: non c'è nulla da pubblicare.",
  rapida:
    'Tra circa 1 minuto è online: https://hl99s.github.io/libreria/\n' +
    'Le prove con il motore di Safari finiscono dopo: se falliscono va corretto e pubblicato di nuovo.',
  completa: 'È online quando passano tutte le prove, tra 2-3 minuti: https://hl99s.github.io/libreria/',
}
console.log('\nInviato. ' + ATTESA[scelta])
console.log('Andamento: https://github.com/HL99s/libreria/actions')
