import { dati, salva } from './archivio'
import { deposito } from './deposito'
import { chiave, daInviare } from './dispositivo'
import { API, chiama, codifica, decodifica, Errore } from './github'
import type { Dati } from '../dominio/tipi'
import { testo, unisci } from '../dominio/unione'

const FILE = API + '/contents/collezione.json'
const SCOLLEGATO = 'Solo su questo dispositivo'

/** Scritta sulla sincronizzazione. */
export const stato = deposito('')
export const chiaveDaRifare = () => !chiave.get() || /^Chiave|^La chiave/.test(stato.get())

/** L'ultimo errore, vuoto se è andato tutto bene. Resta anche mentre si ritenta, così l'avviso non va e viene. */
export const problema = deposito('')
export const SENZA_RETE = /^Nessuna connessione/

/** Con la rete debole il telefono non risulta scollegato, quindi nessun evento farebbe ripartire l'invio. */
const RITENTA = 45_000

let timer: ReturnType<typeof setTimeout> | undefined
let inCorso = false
let ancora = false

export function programma() {
  if (!chiave.get()) return stato.set(SCOLLEGATO)
  stato.set('Da inviare…')
  clearTimeout(timer)
  timer = setTimeout(sincronizza, 2500)
}

async function leggiRemoto(): Promise<{ sha?: string; remoto: Pick<Dati, 'serie'> }> {
  const r = await chiama(FILE)
  if (r.status === 404) return { remoto: { serie: {} } }
  if (!r.ok) throw new Errore('GitHub ha risposto con un errore (' + r.status + ')')
  const f = await r.json().catch(() => {
    throw new Errore('Nessuna connessione') // interrotta a metà
  })
  try {
    const remoto = JSON.parse(decodifica(f.content))
    if (remoto.serie) return { sha: f.sha, remoto }
  } catch {
    // sotto: stesso errore del file senza serie
  }
  throw new Errore('File dei dati illeggibile')
}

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
    const { sha, remoto } = await leggiRemoto()
    // scollegato durante l'attesa: la collezione non va riscritta sul dispositivo
    if (!chiave.get()) return stato.set(SCOLLEGATO)
    const prima = testo(dati.get())
    const uniti = unisci(dati.get(), remoto)
    const mio = testo(uniti)
    if (mio !== prima) salva(uniti)
    if (sha && mio === testo({ versione: 1, serie: remoto.serie })) return fatto(mio)
    const w = await chiama(FILE, {
      method: 'PUT',
      body: JSON.stringify({ message: 'Aggiorna collezione', content: codifica(mio + '\n'), ...(sha && { sha }) }),
    })
    if (w.ok) return fatto(mio)
    if (w.status === 404) throw new Errore('La chiave non ha accesso al repository dei dati')
    // un altro dispositivo ha scritto nel frattempo: si rilegge e si riprova
    if ((w.status !== 409 && w.status !== 422) || prova >= 4) throw new Errore('Invio non riuscito (' + w.status + ')')
    await new Promise((f) => setTimeout(f, 300 * (prova + 1)))
  }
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
    await scambia()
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
  if (ancora) {
    ancora = false
    programma()
  }
}
