// Ritorno a una versione precedente della collezione. Usato da script/salvataggi.ts, non dall'app.
import { diSerie, NOMI_COLLEZIONI, parte, type Archivio, type Collezione } from './collezioni'
import { eliminaOggetto } from './oggetti'
import { attive, dividi, dopo, elimina, entrato, regolari } from './serie'
import { inTesto } from './testi'
import { MAPPE, type Dati, type Mappa, type Oggetto, type Serie } from './tipi'
import { testo, unisci } from './unione'

/** Le versioni fino al 27/12/2026 hanno anche i volumi usciti e la data del prossimo, che non si usano più: non si riportano. */
function senzaCampiTolti(s: Serie): Serie {
  const x: Serie & { usciti?: number; prossima?: string } = { ...s }
  delete x.usciti
  delete x.prossima
  return x
}

function scheda(s: Serie) {
  const x: Partial<Serie> = senzaCampiTolti(s)
  for (const m of MAPPE) delete x[m]
  delete x.t
  return x as Record<string, unknown>
}

/** `conData` = ciò che ritorna conserva il giorno in cui era entrato: per i volumi da comprare non serve. */
function ripristinaMappa(ora: Mappa = {}, allora: Mappa = {}, conData: boolean): Mappa {
  const m = { ...ora }
  for (const k of new Set([...Object.keys(ora), ...Object.keys(allora)])) {
    const si = allora[k]?.[0] ? 1 : 0
    if ((ora[k]?.[0] ? 1 : 0) === si) continue
    const t = dopo(Math.max(ora[k]?.[1] || 0, allora[k]?.[1] || 0))
    m[k] = si && conData ? [si, t, entrato(allora[k])] : [si, t]
  }
  return m
}

/**
 * La serie com'era allora, con date di adesso dove qualcosa cambia: così vince sulle copie dei dispositivi.
 * `allora` assente = la serie non esisteva ancora. Se non cambia nulla restituisce `ora`.
 */
export function ripristinaSerie(ora: Serie | undefined, allora: Serie | undefined): Serie | undefined {
  if (!allora || allora.eliminata) return ora && !ora.eliminata ? elimina(ora, true) : ora
  const cambiata = !ora || testo(scheda(ora)) !== testo(scheda(allora))
  const x: Serie = cambiata ? { ...senzaCampiTolti(allora), t: dopo(Math.max(ora?.t || 0, allora.t)) } : { ...ora }
  for (const m of MAPPE) {
    const u = ripristinaMappa(ora?.[m], allora[m], m !== 'cerca')
    if (m === 'vol' || Object.keys(u).length) x[m] = u
    else delete x[m]
  }
  return ora && testo(x) === testo(ora) ? ora : x
}

/** Come `ripristinaSerie`, per un Funko o un LEGO. */
export function ripristinaOggetto(ora: Oggetto | undefined, allora: Oggetto | undefined): Oggetto | undefined {
  if (!allora || allora.eliminato) return ora && !ora.eliminato ? eliminaOggetto(ora, true) : ora
  const x = { ...allora, t: dopo(Math.max(ora?.t || 0, allora.t)) }
  return ora && testo({ ...x, t: ora.t }) === testo(ora) ? ora : x
}

/**
 * I dati di una versione precedente, dai file che c'erano. `presenti` = le collezioni di cui dice qualcosa: le altre
 * non esistevano ancora e non vanno toccate, altrimenti risulterebbero tutte da eliminare.
 */
export function diAllora(file: Partial<Record<Collezione, Archivio>>): { dati: Dati; presenti: Set<Collezione> } {
  const dati = NOMI_COLLEZIONI.reduce<Dati>((d, c) => (file[c] ? unisci(d, file[c]) : d), { versione: 1, serie: {} })
  // prima della divisione le light novel stavano insieme ai manga
  const presenti = NOMI_COLLEZIONI.filter(
    (c) => file[c] || (diSerie(c) && Object.keys(parte(dati, c).serie!).length > 0),
  )
  return { dati, presenti: new Set(presenti) }
}

const NOMI: Record<string, string> = {
  altri: 'altri titoli',
  cop: 'copertina',
  copOr: 'copertina originale',
  conclusa: 'completa',
  segui: 'da finire',
  cercato: 'da comprare',
  gruppo: 'serie o tema',
}
const mostra = (v: unknown) => (v === true ? 'sì' : v === undefined || v === '' || v === false ? 'niente' : String(v))
const voce = (k: string) => {
  const [n, e] = dividi(k)
  return n ? `${e} del volume ${n}` : e
}

const senzaInterni = (o: Oggetto) => {
  const x: Partial<Oggetto> = { ...o }
  delete x.t
  delete x.tipo
  delete x.eliminato
  return x as Record<string, unknown>
}
/** Come `differenzeInParole`, per un Funko o un LEGO. */
export function differenzeOggetto(ora: Oggetto | undefined, poi: Oggetto | undefined): string[] {
  const c = ora && !ora.eliminato ? ora : undefined
  if (!poi || poi.eliminato) return c ? ['viene eliminato'] : []
  if (!c) return ['ritorna nella collezione']
  const a = senzaInterni(c)
  const b = senzaInterni(poi)
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((k) => mostra(a[k]) !== mostra(b[k]))
    .map((k) => `${NOMI[k] || k}: ${mostra(a[k])} -> ${mostra(b[k])}`)
}

/** Cosa cambia passando da `ora` a `poi`, in parole. */
export function differenzeInParole(ora: Serie | undefined, poi: Serie | undefined): string[] {
  const c = ora && !ora.eliminata ? ora : undefined
  const d = poi && !poi.eliminata ? poi : undefined
  if (!d) return c ? ['viene eliminata'] : []
  const r = c ? [] : ['ritorna nella collezione']
  const a = c ? scheda(c) : {}
  const b = scheda(d)
  if (c)
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      if (mostra(a[k]) !== mostra(b[k])) r.push(`${NOMI[k] || k}: ${mostra(a[k])} -> ${mostra(b[k])}`)
  const confronta = (prima: string[], dopo: string[], si: string, no: string, scrivi: (l: string[]) => string) => {
    const piu = dopo.filter((x) => !prima.includes(x))
    const meno = prima.filter((x) => !dopo.includes(x))
    if (piu.length) r.push(si + ' ' + scrivi(piu))
    if (meno.length) r.push(no + ' ' + scrivi(meno))
  }
  const volumi = (s?: Serie) => (s ? regolari(s).map(String) : [])
  const voci = (l: string[]) => l.map(voce).join(', ')
  confronta(volumi(c), volumi(d), '+ volumi', '- volumi', (l) => inTesto(l.map(Number)))
  confronta(attive(c?.ed), attive(d.ed), '+ edizioni:', '- edizioni:', voci)
  confronta(attive(c?.cerca), attive(d.cerca), '+ da comprare:', '- da comprare:', voci)
  return r
}
