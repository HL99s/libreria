// npm run copia: salva sul PC collezione, copertine e cronologia.
// npm run ripristina: riporta la collezione, o solo alcune serie, a una versione precedente.
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { runnerImport } from 'vite'
import type { Dati } from '../src/dominio/tipi'

const DATI = process.env.LIBRERIA_DATI || 'https://github.com/HL99s/libreria-dati.git'
const CARTELLA = process.env.LIBRERIA_BACKUP || join(homedir(), 'Documents', 'Backup', 'Libreria')
const FILE = 'collezione.json'

class Ferma extends Error {}
const temporanea = mkdtempSync(join(tmpdir(), 'libreria-'))
const repo = join(temporanea, 'dati')
const git = (...a: string[]) =>
  execFileSync('git', ['-C', repo, ...a], {
    encoding: 'utf8',
    maxBuffer: 1e9,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()

function scarica() {
  try {
    // senza autocrlf: Git su Windows cambierebbe gli a capo del file
    execFileSync('git', ['clone', '-q', '-c', 'core.autocrlf=false', DATI, repo], {
      stdio: ['ignore', 'ignore', 'pipe'],
    })
  } catch (e) {
    throw new Ferma('Non riesco a scaricare i dati da GitHub:\n' + (e as { stderr: string }).stderr)
  }
}

function leggi(testo: string, nome: string): Dati {
  try {
    const d = JSON.parse(testo)
    if (d.serie) return d
  } catch {
    // sotto: stesso errore del file senza serie
  }
  throw new Ferma(`${nome} non contiene una collezione leggibile.`)
}

function copia() {
  scarica()
  const sha = git('rev-parse', '--short=10', 'HEAD')
  mkdirSync(CARTELLA, { recursive: true })
  const gia = readdirSync(CARTELLA).find((n) => n.endsWith(' ' + sha))
  if (gia) return console.log('Niente di nuovo, la copia più recente è già qui:\n' + join(CARTELLA, gia))
  const d = leggi(readFileSync(join(repo, FILE), 'utf8'), FILE)
  // si prepara a parte: una copia interrotta a metà non deve sembrare buona
  const parziale = mkdtempSync(join(CARTELLA, 'incompleta-'))
  try {
    cpSync(join(repo, FILE), join(parziale, FILE))
    if (existsSync(join(repo, 'copertine')))
      cpSync(join(repo, 'copertine'), join(parziale, 'copertine'), { recursive: true })
    git('bundle', 'create', join(parziale, 'cronologia.bundle'), '--all')
    git('bundle', 'verify', join(parziale, 'cronologia.bundle'))
    const finale = join(CARTELLA, new Date().toLocaleDateString('sv') + ' ' + sha)
    renameSync(parziale, finale)
    console.log(`Copiate ${Object.values(d.serie).filter((s) => !s.eliminata).length} serie in:\n${finale}`)
  } catch (e) {
    rmSync(parziale, { recursive: true, force: true })
    throw e
  }
}

/** Moduli dell'app: li carica Vite, perché Node da solo non risolve gli import senza estensione. */
const modulo = async <T>(percorso: string) =>
  (await runnerImport<T>(percorso, { configFile: false, logLevel: 'error' })).module

async function ripristina(file?: string) {
  const r = await modulo<typeof import('../src/dominio/ripristino')>('./src/dominio/ripristino.ts')
  const serie = await modulo<typeof import('../src/dominio/serie')>('./src/dominio/serie.ts')
  const testi = await modulo<typeof import('../src/dominio/testi')>('./src/dominio/testi.ts')
  const unione = await modulo<typeof import('../src/dominio/unione')>('./src/dominio/unione.ts')
  const rl = createInterface({ input: process.stdin })
  const righe = rl[Symbol.asyncIterator]()
  const chiedi = async (t: string) => {
    process.stdout.write('\n' + t + ' ')
    return ((await righe.next()).value ?? '').trim()
  }
  try {
    scarica()
    const attuale = leggi(readFileSync(join(repo, FILE), 'utf8'), 'Il file attuale su GitHub')
    let vecchia: Dati
    let nome: string
    if (file) {
      nome = 'copia ' + file
      vecchia = leggi(readFileSync(file, 'utf8'), file)
    } else {
      const versioni = git('log', '-30', '--format=%h%x09%cI%x09%s', '--', FILE)
        .split('\n')
        .map((x) => x.split('\t'))
        .slice(1)
      if (!versioni.length) throw new Ferma('Non ci sono versioni precedenti.')
      console.log('Versioni precedenti, dalla più recente:')
      versioni.forEach(([, d, t], i) =>
        console.log(
          `${String(i + 1).padStart(3)}. ${new Date(d).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}  ${t}`,
        ),
      )
      const n = await chiedi('Quale? (numero, Invio per uscire)')
      if (!n) return console.log('Non ho cambiato nulla.')
      const v = /^\d+$/.test(n) && versioni[+n - 1]
      if (!v) throw new Ferma('Numero non valido: non ho cambiato nulla.')
      nome = `versione del ${new Date(v[1]).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`
      vecchia = leggi(git('show', `${v[0]}:${FILE}`), 'Quella versione')
    }

    const cambi = [...new Set([...Object.keys(attuale.serie), ...Object.keys(vecchia.serie)])]
      .map((id) => ({ id, ora: attuale.serie[id], poi: r.ripristinaSerie(attuale.serie[id], vecchia.serie[id]) }))
      .map((c) => ({ ...c, titolo: (c.ora || c.poi)?.titolo, righe: r.differenzeInParole(c.ora, c.poi) }))
      .filter((c) => c.righe.length)
      .sort((a, b) => a.titolo.localeCompare(b.titolo, 'it'))
    if (!cambi.length) return console.log('\nLa collezione è già uguale a quella versione.')
    console.log(`\nCosa cambierebbe tornando alla ${nome}:`)
    cambi.forEach((c, i) =>
      console.log(`${String(i + 1).padStart(3)}. ${c.titolo}\n${c.righe.map((x) => '       ' + x).join('\n')}`),
    )

    const quali = await chiedi('Quali serie ripristino? (es. 1-3, 7 oppure "tutte", Invio per uscire)')
    if (!quali) return console.log('Non ho cambiato nulla.')
    const numeri = /^tutte$/i.test(quali) ? new Set(cambi.map((_, i) => i + 1)) : testi.daTesto(quali)
    if (!numeri?.size || Math.max(...numeri) > cambi.length)
      throw new Ferma('Scelta non valida: non ho cambiato nulla.')
    const scelte = cambi.filter((_, i) => numeri.has(i + 1))
    console.log(`\nSerie da ripristinare: ${scelte.map((c) => c.titolo).join(', ')}`)
    if (!/^s[iì]$/i.test(await chiedi('Scrivi "si" per confermare:'))) return console.log('Non ho cambiato nulla.')

    const nuova = {
      ...attuale,
      serie: { ...attuale.serie, ...Object.fromEntries(scelte.flatMap((c) => (c.poi ? [[c.id, c.poi]] : []))) },
    }
    writeFileSync(join(repo, FILE), unione.testo(nuova) + '\n')
    git('commit', '-qam', `Ripristina ${scelte.length} serie`)
    try {
      git('push', '-q', 'origin', 'HEAD')
    } catch (e) {
      throw new Ferma(
        "Non ho cambiato nulla: GitHub ha rifiutato l'invio. Se un dispositivo ha appena sincronizzato, riprova.\n" +
          (e as { stderr: string }).stderr,
      )
    }
    console.log(
      `\nFatto: ora hai ${serie.elenco(nuova).length} serie. I dispositivi si aggiornano alla prossima sincronizzazione.`,
    )
    console.log('Anche questo ripristino è nella cronologia, quindi si può annullare allo stesso modo.')
  } finally {
    rl.close()
  }
}

try {
  const [comando, file] = process.argv.slice(2)
  if (comando === 'copia') copia()
  else if (comando === 'ripristina') await ripristina(file)
  else throw new Ferma('Usa npm run copia oppure npm run ripristina.')
} catch (e) {
  console.error('\n' + (e instanceof Ferma ? e.message : (e as Error).stack))
  process.exitCode = 1
} finally {
  rmSync(temporanea, { recursive: true, force: true })
}
