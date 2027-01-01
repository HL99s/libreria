import { daAggiornare } from './aggiornamento'
import { base, dati, salva } from './archivio'
import { deposito } from './deposito'
import { chiave, daInviare } from './dispositivo'
import { API, chiama, codifica, decodifica, Errore } from './github'
import {
  COLLEZIONI,
  codici,
  daFile,
  NOMI_COLLEZIONI,
  parte,
  type Archivio,
  type Collezione,
} from '../domain/collezioni'
import type { Dati } from '../domain/tipi'
import { testo, unisci } from '../domain/unione'

const indirizzo = (c: Collezione) => API + '/contents/' + COLLEZIONI[c].file
const SCOLLEGATO = 'Senza GitHub'

/** Scritta sulla sincronizzazione. */
export const stato = deposito('')
/** Gli errori che si risolvono con un'altra chiave: i messaggi sono in `github.ts` e qui sotto. */
export const CHIAVE = /^(Chiave|La chiave) /
export const chiaveDaRifare = () => !chiave.get() || CHIAVE.test(stato.get())

/** L'ultimo errore, vuoto se è andato tutto bene. Resta anche mentre si ritenta, così l'avviso non va e viene. */
export const problema = deposito('')
const SENZA_RETE = /^Nessuna connessione/
/** Si risolvono da soli riprovando, senza che l'utente faccia nulla. */
export const PASSEGGERO = /^(Nessuna connessione|GitHub ha risposto|Troppe richieste|Invio non riuscito)/

/** Con la rete debole il telefono non risulta scollegato, quindi nessun evento farebbe ripartire l'invio. */
const RITENTA = 45_000

let timer: ReturnType<typeof setTimeout> | undefined
let inCorso = false
let ancora = false
/** Quando è finita l'ultima. */
let ultima = 0

export function programma() {
  if (!chiave.get()) return stato.set(SCOLLEGATO)
  stato.set('Da inviare…')
  clearTimeout(timer)
  timer = setTimeout(sincronizza, 2500)
}

interface Remoto {
  c: Collezione
  /** Assente se il file non c'è ancora. */
  sha?: string
  archivio?: Archivio
}

async function leggiRemoto(c: Collezione): Promise<Remoto> {
  const r = await chiama(indirizzo(c))
  if (r.status === 404) return { c }
  if (!r.ok) throw new Errore('GitHub ha risposto con un errore (' + r.status + ')')
  const f = await r.json().catch(() => {
    throw new Errore('Nessuna connessione') // interrotta a metà
  })
  try {
    const archivio = daFile(JSON.parse(decodifica(f.content)), c)
    if (archivio) return { c, sha: f.sha, archivio }
  } catch {
    // sotto: stesso errore del file senza contenuto
  }
  throw new Errore('File dei dati illeggibile')
}

/** I file cambiati, da scrivere. */
const daScrivere = (d: Dati, remoti: Remoto[]) =>
  remoti
    .map((r) => ({ ...r, nuovo: parte(d, r.c) }))
    .filter(({ nuovo, archivio }) => (archivio ? testo(nuovo) !== testo(archivio) : codici(nuovo).length > 0))

function fatto(inviato: string) {
  if (testo(dati.get()) !== inviato) {
    ancora = true
    return
  }
  daInviare.set(false)
  stato.set('Sincronizzato')
}

async function scambia() {
  for (let prova = 0; ; prova++) {
    const remoti = await Promise.all(NOMI_COLLEZIONI.map(leggiRemoto))
    // scollegato durante l'attesa: la collezione non va riscritta sul dispositivo
    if (!chiave.get()) return stato.set(SCOLLEGATO)
    const prima = testo(dati.get())
    const suGitHub = remoti.reduce<Dati>((d, { archivio }) => (archivio ? unisci(d, archivio) : d), {
      versione: 1,
      serie: {},
    })
    const uniti = unisci(dati.get(), suGitHub, base.get())
    const mio = testo(uniti)
    if (mio !== prima)
      try {
        salva(uniti)
      } catch {
        throw new Errore('Memoria piena: le novità da GitHub non ci stanno')
      }
    // dopo `salva`: se l'app si chiudesse a metà, i dati vecchi sembrerebbero cambiati qui
    // nessun file: può essere la chiave che non vede più il repository, e senza `base` si perderebbe chi ha cambiato cosa
    if (remoti.some((r) => r.archivio)) base.set(suGitHub)
    if (await scrivi(daScrivere(uniti, remoti), suGitHub, prova)) {
      base.set(uniti)
      return fatto(mio)
    }
    await new Promise((f) => setTimeout(f, 300 * (prova + 1)))
  }
}

/** Uno alla volta: GitHub rifiuta due scritture insieme. `false` se nel frattempo ha scritto un altro dispositivo. */
async function scrivi(file: ReturnType<typeof daScrivere>, suGitHub: Dati, prova: number) {
  let ora = suGitHub
  for (const { c, sha, nuovo } of file) {
    const w = await chiama(indirizzo(c), {
      method: 'PUT',
      body: JSON.stringify({
        message: 'Aggiorna ' + COLLEZIONI[c].nome,
        content: codifica(testo(nuovo) + '\n'),
        ...(sha && { sha }),
      }),
    })
    if (w.ok) {
      // subito, non alla fine: se il prossimo file non passa, questo sembrerebbe cambiato da un altro dispositivo e il
      // suo valore vincerebbe su quello che si scrivesse qui dopo
      ora = {
        ...ora,
        serie: { ...ora.serie, ...nuovo.serie },
        ...(nuovo.oggetti && { oggetti: { ...ora.oggetti, ...nuovo.oggetti } }),
      }
      base.set(ora)
      continue
    }
    if (w.status === 404) throw new Errore('La chiave non ha accesso al repository dei dati')
    // si rilegge tutto e si riprova
    if ((w.status !== 409 && w.status !== 422) || prova >= 4) throw new Errore('Invio non riuscito (' + w.status + ')')
    return false
  }
  return true
}

export async function sincronizza() {
  if (!chiave.get()) return stato.set(SCOLLEGATO)
  if (inCorso) {
    ancora = true
    return
  }
  inCorso = true
  clearTimeout(timer)
  stato.set('Sincronizzo…')
  try {
    if (await daAggiornare()) stato.set('In attesa della nuova versione')
    else await scambia()
    problema.set('')
  } catch (e) {
    const messaggio = e instanceof Errore ? e.message : 'Errore imprevisto'
    const scritta = messaggio + (daInviare.get() ? ' · modifiche da inviare' : '')
    stato.set(scritta)
    problema.set(scritta)
    if (daInviare.get() && SENZA_RETE.test(messaggio)) timer = setTimeout(sincronizza, RITENTA)
    if (!(e instanceof Errore)) console.error(e)
  }
  inCorso = false
  ultima = Date.now()
  if (ancora) {
    ancora = false
    programma()
  }
}

/**
 * Con l'app aperta e visibile: ciò che cambia su un altro dispositivo arriva senza uscire e rientrare, e dopo un errore
 * si riprova. Con una chiave da rifare non serve.
 */
export function controlla() {
  if (!document.hidden && !inCorso && !chiaveDaRifare() && Date.now() - ultima > 30_000) sincronizza()
}
