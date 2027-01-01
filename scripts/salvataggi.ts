// npm run copia: salva sul PC collezioni, copertine e cronologia, e toglie le copie precedenti.
// npm run pulisci: toglie da GitHub le foto che nessuna scheda usa da almeno 30 giorni.
// npm run ripristina: riporta le collezioni, o solo alcune voci, a una versione precedente.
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
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { runnerImport } from 'vite'
import type { Archivio, Collezione } from '../src/domain/collezioni'
import { cronologiaBuona } from './backup.ts'
import { daTogliere, GIORNI } from './pulizia.ts'

const DATI = process.env.LIBRERIA_DATI || 'https://github.com/HL99s/libreria-dati.git'
const CARTELLA = process.env.LIBRERIA_BACKUP || join(homedir(), 'Documents', 'Backup', 'Libreria')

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

function invia() {
  try {
    git('push', '-q', 'origin', 'HEAD')
  } catch (e) {
    throw new Ferma(
      "Non ho cambiato nulla: GitHub ha rifiutato l'invio. Se un dispositivo ha appena sincronizzato, riprova.\n" +
        (e as { stderr: string }).stderr,
    )
  }
}

type Moduli = Awaited<ReturnType<typeof moduli>>
type File = Partial<Record<Collezione, Archivio>>

/** Un file dei dati; `undefined` se non c'era ancora. */
function leggi({ daFile }: Moduli['collezioni'], c: Collezione, testo: string | undefined, nome: string) {
  if (testo === undefined) return
  try {
    const x = JSON.parse(testo)
    if (x?.demo) throw new Ferma(`${nome} viene dalla demo: contiene dati inventati.`)
    const a = daFile(x, c)
    if (a) return a
  } catch (e) {
    if (e instanceof Ferma) throw e
    // sotto: stesso errore del file senza contenuto
  }
  throw new Ferma(`${nome} non contiene una collezione leggibile.`)
}
/** I file di tutte le collezioni, con `prendi` che restituisce il testo di ognuno. */
const leggiTutti = (m: Moduli, prendi: (file: string) => string | undefined, da: string): File =>
  Object.fromEntries(
    m.collezioni.NOMI_COLLEZIONI.map((c) => {
      const { file } = m.collezioni.COLLEZIONI[c]
      return [c, leggi(m.collezioni, c, prendi(file), `${file} (${da})`)]
    }),
  )
const daCartella = (cartella: string) => (file: string) =>
  existsSync(join(cartella, file)) ? readFileSync(join(cartella, file), 'utf8') : undefined

/**
 * Toglie le copie precedenti. Restano quelle la cui versione non è nella cronologia appena copiata, per esempio se il
 * repository è stato rifatto, e tutto ciò che non ha il nome di una copia.
 */
function togliVecchie(nuova: string) {
  for (const nome of readdirSync(CARTELLA)) {
    const sha = /^\d{4}-\d\d-\d\d ([0-9a-f]{10,40})$/.exec(nome)?.[1]
    if (!sha || nome === nuova) continue
    try {
      git('merge-base', '--is-ancestor', sha, 'HEAD')
    } catch {
      console.log(`Lascio "${nome}": la sua versione non è nella copia nuova.`)
      continue
    }
    try {
      rmSync(join(CARTELLA, nome), { recursive: true, force: true })
      console.log(`Eliminata la copia precedente "${nome}", già compresa in quella nuova.`)
    } catch {
      console.log(`Non riesco a eliminare "${nome}": si può togliere a mano.`)
    }
  }
}

async function copia() {
  const m = await moduli()
  scarica()
  const sha = git('rev-parse', '--short=10', 'HEAD')
  mkdirSync(CARTELLA, { recursive: true })
  const gia = readdirSync(CARTELLA).find((n) => n.endsWith(' ' + sha))
  if (gia) return console.log('Niente di nuovo, la copia più recente è già qui:\n' + join(CARTELLA, gia))
  const file = leggiTutti(m, daCartella(repo), 'su GitHub')
  if (!file.manga) throw new Ferma('Nel repository dei dati manca la collezione.')
  const { dati } = m.ripristino.diAllora(file)
  // si prepara a parte: una copia interrotta a metà non deve sembrare buona
  const parziale = mkdtempSync(join(CARTELLA, 'incompleta-'))
  try {
    for (const { file } of Object.values(m.collezioni.COLLEZIONI))
      if (existsSync(join(repo, file))) cpSync(join(repo, file), join(parziale, file))
    if (existsSync(join(repo, 'copertine')))
      cpSync(join(repo, 'copertine'), join(parziale, 'copertine'), { recursive: true })
    git('bundle', 'create', join(parziale, 'cronologia.bundle'), '--all')
    if (!cronologiaBuona(join(parziale, 'cronologia.bundle'), sha, join(temporanea, 'prova.git')))
      throw new Ferma('La copia della cronologia è rovinata: non la tengo, e le copie precedenti restano. Riprova.')
    const nome = new Date().toLocaleDateString('sv') + ' ' + sha
    const finale = join(CARTELLA, nome)
    renameSync(parziale, finale)
    console.log(
      `Copiati ${m.serie.elenco(dati).length} serie e ${m.oggetti.elencoOggetti(dati).length} oggetti in:\n${finale}`,
    )
    togliVecchie(nome)
  } catch (e) {
    rmSync(parziale, { recursive: true, force: true })
    throw e
  }
}

/** Le foto tolte restano nella cronologia: `ripristina` le recupera insieme alla scheda. */
async function pulisci() {
  await copia() // scarica anche il repository
  const via = daTogliere(repo)
  if (!via.length)
    return console.log(`\nNessuna foto da togliere: sono tutte in uso, o lo erano negli ultimi ${GIORNI} giorni.`)
  console.log(`\nFoto non usate da almeno ${GIORNI} giorni:\n${via.map((f) => '  ' + f).join('\n')}`)
  process.stdout.write(`\nScrivi "si" per toglierle (${via.length}): `)
  const rl = createInterface({ input: process.stdin })
  const risposta = (await rl[Symbol.asyncIterator]().next()).value ?? ''
  rl.close()
  if (!/^s[iì]$/i.test(risposta.trim())) return console.log('Non ho cambiato nulla.')
  git('rm', '-q', '--', ...via)
  git('commit', '-qm', via.length === 1 ? 'Toglie una foto non più usata' : `Toglie ${via.length} foto non più usate`)
  invia()
  console.log(`\nFatto: foto tolte, ${via.length}. Restano nella cronologia.`)
}

/** Moduli dell'app: li carica Vite, perché Node da solo non risolve gli import senza estensione. */
const modulo = async <T>(percorso: string) =>
  (await runnerImport<T>(percorso, { configFile: false, logLevel: 'error' })).module

const moduli = async () => ({
  collezioni: await modulo<typeof import('../src/domain/collezioni')>('./src/domain/collezioni.ts'),
  oggetti: await modulo<typeof import('../src/domain/oggetti')>('./src/domain/oggetti.ts'),
  ripristino: await modulo<typeof import('../src/domain/ripristino')>('./src/domain/ripristino.ts'),
  serie: await modulo<typeof import('../src/domain/serie')>('./src/domain/serie.ts'),
  testi: await modulo<typeof import('../src/domain/testi')>('./src/domain/testi.ts'),
  tipo: await modulo<typeof import('../src/domain/tipoSerie')>('./src/domain/tipoSerie.ts'),
  unione: await modulo<typeof import('../src/domain/unione')>('./src/domain/unione.ts'),
})

/** Da una copia si leggono tutti i file nella cartella di quello indicato. */
function daCopia(m: Moduli, percorso: string): File {
  const nomi = Object.values(m.collezioni.COLLEZIONI).map((c) => basename(c.file))
  if (!nomi.includes(basename(percorso))) throw new Ferma('Indica uno di questi file: ' + nomi.join(', '))
  const file = leggiTutti(m, daCartella(dirname(dirname(resolve(percorso)))), 'copia')
  // senza questo controllo una copia con la disposizione vecchia sembrerebbe uguale alla collezione di adesso
  if (!Object.values(file).some(Boolean))
    throw new Ferma('In questa copia non c\'è la cartella "dati": non si può ripristinare con questo comando.')
  return file
}

/** Il percorso della foto nel repository; assente se non c'è o se la voce viene eliminata. */
const fotoDi = (c: Collezione, x?: { cop?: string; eliminata?: boolean; eliminato?: boolean }) =>
  x?.cop && !x.eliminata && !x.eliminato ? `copertine/${c}/${x.cop}` : undefined

/**
 * Rimette una foto che non c'è più: dalla cronologia, com'era prima di essere tolta, o dalla copia indicata.
 * Un nome non si riusa mai, quindi è sempre quella giusta. `false` se non si trova.
 */
function recupera(foto: string, copia?: string) {
  const tolta = git('log', '-1', '--no-renames', '--diff-filter=D', '--format=%H', '--', foto)
  if (tolta) git('checkout', tolta + '^', '--', foto)
  else if (copia && existsSync(join(copia, foto))) {
    cpSync(join(copia, foto), join(repo, foto))
    git('add', '--', foto)
  } else return false
  return true
}

async function ripristina(percorso?: string) {
  const m = await moduli()
  const FILE = Object.values(m.collezioni.COLLEZIONI).map((c) => c.file)
  const rl = createInterface({ input: process.stdin })
  const righe = rl[Symbol.asyncIterator]()
  const chiedi = async (t: string) => {
    process.stdout.write('\n' + t + ' ')
    return ((await righe.next()).value ?? '').trim()
  }
  try {
    scarica()
    const attuale = m.ripristino.diAllora(leggiTutti(m, daCartella(repo), 'su GitHub')).dati
    let file: File
    let nome: string
    if (percorso) {
      nome = 'copia ' + percorso
      file = daCopia(m, percorso)
    } else {
      const versioni = git('log', '-30', '--format=%h%x09%cI%x09%s', '--', ...FILE)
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
      const presenti = git('ls-tree', '-r', '--name-only', v[0]).split('\n')
      file = leggiTutti(m, (f) => (presenti.includes(f) ? git('show', `${v[0]}:${f}`) : undefined), 'quella versione')
    }

    const { dati: allora, presenti } = m.ripristino.diAllora(file)
    const serie = [...new Set([...Object.keys(attuale.serie), ...Object.keys(allora.serie)])]
      .filter((id) => presenti.has(m.tipo.tipoDi(attuale.serie[id] || allora.serie[id])))
      .map((id) => {
        const ora = attuale.serie[id]
        const poi = m.ripristino.ripristinaSerie(ora, allora.serie[id])
        const righe = m.ripristino.differenzeInParole(ora, poi)
        return {
          titolo: (ora || poi)?.titolo ?? '',
          righe,
          foto: poi && fotoDi(m.tipo.tipoDi(poi), poi),
          applica: () => poi && (attuale.serie[id] = poi),
        }
      })
    const oggettiOra = attuale.oggetti || {}
    const oggettiAllora = allora.oggetti || {}
    const oggetti = [...new Set([...Object.keys(oggettiOra), ...Object.keys(oggettiAllora)])]
      .filter((id) => presenti.has((oggettiOra[id] || oggettiAllora[id]).tipo))
      .map((id) => {
        const ora = oggettiOra[id]
        const poi = m.ripristino.ripristinaOggetto(ora, oggettiAllora[id])
        const { tipo, nome: n } = ora || oggettiAllora[id] // `poi` manca se la copia ha solo un eliminato
        const righe = m.ripristino.differenzeOggetto(ora, poi)
        const titolo = `${n} (${m.collezioni.COLLEZIONI[tipo].nome})`
        return {
          titolo,
          righe,
          foto: fotoDi(tipo, poi),
          applica: () => poi && (attuale.oggetti = { ...attuale.oggetti, [id]: poi }),
        }
      })
    const cambi = [...serie, ...oggetti]
      .filter((c) => c.righe.length)
      .sort((a, b) => a.titolo.localeCompare(b.titolo, 'it'))
    if (!cambi.length) return console.log('\nLa collezione è già uguale a quella versione.')
    console.log(`\nCosa cambierebbe tornando alla ${nome}:`)
    cambi.forEach((c, i) =>
      console.log(`${String(i + 1).padStart(3)}. ${c.titolo}\n${c.righe.map((x) => '       ' + x).join('\n')}`),
    )

    const quali = await chiedi('Quali ripristino? (es. 1-3, 7 oppure "tutto", Invio per uscire)')
    if (!quali) return console.log('Non ho cambiato nulla.')
    const numeri = /^tutt[eio]$/i.test(quali) ? new Set(cambi.map((_, i) => i + 1)) : m.testi.daTesto(quali)
    if (!numeri?.size || Math.max(...numeri) > cambi.length)
      throw new Ferma('Scelta non valida: non ho cambiato nulla.')
    const scelte = cambi.filter((_, i) => numeri.has(i + 1))
    console.log(`\nDa ripristinare: ${scelte.map((c) => c.titolo).join(', ')}`)
    if (!/^s[iì]$/i.test(await chiedi('Scrivi "si" per confermare:'))) return console.log('Non ho cambiato nulla.')

    for (const c of scelte) c.applica()
    for (const c of m.collezioni.NOMI_COLLEZIONI) {
      const nuovo = m.collezioni.parte(attuale, c)
      const qui = join(repo, m.collezioni.COLLEZIONI[c].file)
      if (m.collezioni.codici(nuovo).length || existsSync(qui)) writeFileSync(qui, m.unione.testo(nuovo) + '\n')
    }
    git('add', '--', ...FILE.filter((f) => existsSync(join(repo, f))))
    const copia = percorso && dirname(dirname(resolve(percorso)))
    const mancanti = scelte.filter((c) => c.foto && !existsSync(join(repo, c.foto)))
    const perse = mancanti.filter((c) => !recupera(c.foto!, copia))
    git('commit', '-qm', `Ripristina ${scelte.length === 1 ? 'una voce' : scelte.length + ' voci'}`)
    invia()
    console.log(
      `\nFatto: ora hai ${m.serie.elenco(attuale).length} serie e ${m.oggetti.elencoOggetti(attuale).length} oggetti. I dispositivi si aggiornano alla prossima sincronizzazione.`,
    )
    if (mancanti.length > perse.length) console.log(`Foto recuperate: ${mancanti.length - perse.length}.`)
    if (perse.length) console.log(`Foto non trovate, da rimettere a mano: ${perse.map((c) => c.titolo).join(', ')}.`)
    console.log('Anche questo ripristino è nella cronologia, quindi si può annullare allo stesso modo.')
  } finally {
    rl.close()
  }
}

try {
  const [comando, file] = process.argv.slice(2)
  if (comando === 'copia') await copia()
  else if (comando === 'ripristina') await ripristina(file)
  else if (comando === 'pulisci') await pulisci()
  else throw new Ferma('Usa npm run copia, npm run ripristina o npm run pulisci.')
} catch (e) {
  console.error('\n' + (e instanceof Ferma ? e.message : (e as Error).stack))
  process.exitCode = 1
} finally {
  rmSync(temporanea, { recursive: true, force: true })
}
