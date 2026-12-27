// npm run pubblica: esegue tutte le prove e, solo se passano, invia i commit a GitHub, che pubblica l'app.
import { execSync } from 'node:child_process'

const git = (c: string) => execSync('git ' + c, { encoding: 'utf8' }).trim()
const esegui = (c: string) => execSync(c, { stdio: 'inherit' })
const ferma = (t: string): never => {
  console.error('\n' + t)
  process.exit(1)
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

console.log('Da pubblicare:\n' + git('log --format="  %s" origin/main..HEAD') + '\n')
try {
  esegui('npm run controlla')
} catch {
  ferma('Le prove non passano: non ho pubblicato nulla.')
}
try {
  esegui('git push origin main')
} catch {
  ferma('Prove superate, ma il push non è riuscito.')
}
console.log('\nInviato. Tra circa 2 minuti è online: https://hl99s.github.io/libreria/')
console.log('Andamento: https://github.com/HL99s/libreria/actions')
