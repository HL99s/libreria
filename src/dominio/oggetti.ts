// Funko Pop e set LEGO: ognuno è un pezzo solo, senza volumi né edizioni.
import { dopo } from './serie'
import { norm } from './testi'
import type { Dati, Oggetto, TipoOggetto } from './tipi'

export type VoceOggetto = [string, Oggetto]
export type Oggetti = Record<string, Oggetto>

/** Le parole che cambiano tra una collezione e l'altra. */
export const PAROLE = {
  funko: {
    uno: 'Funko Pop',
    tanti: 'Funko Pop',
    aggiungi: 'Aggiungi Funko',
    gruppo: 'Serie',
    esempio: 'es. One Piece',
  },
  lego: { uno: 'set', tanti: 'set', aggiungi: 'Aggiungi set', gruppo: 'Tema', esempio: 'es. Star Wars' },
}

const perNome = (a: Oggetto, b: Oggetto) =>
  a.nome.localeCompare(b.nome, 'it', { numeric: true }) ||
  (a.numero || '').localeCompare(b.numero || '', 'it', { numeric: true })

/** Quelli non eliminati di una collezione, in ordine di nome, compresi quelli da comprare. */
export const elencoOggetti = (d: Dati, tipo?: TipoOggetto): VoceOggetto[] =>
  Object.entries(d.oggetti || {})
    .filter(([, o]) => !o.eliminato && (!tipo || o.tipo === tipo))
    .sort((a, b) => perNome(a[1], b[1]))
export const posseduto = (o: Oggetto) => !o.cercato

export const ORDINI_OGGETTI = {
  nome: { nome: 'per nome', confronta: null },
  numero: {
    nome: 'per numero',
    // quelli senza numero in fondo
    confronta: (a: Oggetto, b: Oggetto) =>
      +!a.numero - +!b.numero || (a.numero || '').localeCompare(b.numero || '', 'it', { numeric: true }),
  },
  aggiunta: {
    nome: 'per data di aggiunta',
    confronta: (a: Oggetto, b: Oggetto) => (b.aggiunta || '').localeCompare(a.aggiunta || ''),
  },
}
export type OrdineOggetti = keyof typeof ORDINI_OGGETTI

/** Ogni parola cercata deve trovarsi in uno dei testi; "#12" vale "12". */
export function filtraOggetti(l: VoceOggetto[], cerca: string, gruppo: string, ordine: OrdineOggetti) {
  const p = norm(cerca).split(/\s+/).filter(Boolean)
  const f = ORDINI_OGGETTI[ordine].confronta
  const trovati = l.filter(([, o]) => {
    const t = norm([o.nome, o.numero && '#' + o.numero, o.gruppo, o.variante, o.note].filter(Boolean).join(' '))
    return (!gruppo || o.gruppo === gruppo) && p.every((x) => t.includes(x))
  })
  return f ? trovati.toSorted((a, b) => f(a[1], b[1])) : trovati
}
export const gruppi = (l: VoceOggetto[]) =>
  [...new Set(l.flatMap(([, o]) => o.gruppo || []))].sort((a, b) => a.localeCompare(b, 'it'))

const impronta = (o: Pick<Oggetto, 'nome' | 'numero' | 'variante'>) =>
  [o.nome, (o.numero || '').replace(/^0+(?=\d)/, ''), o.variante || ''].map(norm).join('|')
/** Lo stesso pezzo, già nella collezione o da comprare. */
export const uguale = (l: VoceOggetto[], o: Pick<Oggetto, 'nome' | 'numero' | 'variante'>) =>
  l.find(([, x]) => impronta(x) === impronta(o))

// ---- modifiche: restituiscono sempre un oggetto nuovo ----

export interface CampiOggetto {
  nome: string
  numero: string
  gruppo: string
  variante: string
  /** Solo cifre. */
  pezzi: string
  note: string
  aggiunta: string
  cercato: boolean
}
export const campiOggetto = (o?: Oggetto): CampiOggetto => ({
  nome: o?.nome || '',
  numero: o?.numero || '',
  gruppo: o?.gruppo || '',
  variante: o?.variante || '',
  pezzi: o?.pezzi ? String(o.pezzi) : '',
  note: o?.note || '',
  aggiunta: o?.aggiunta || '',
  cercato: !!o?.cercato,
})

/** Come per le serie, si applica solo ciò che è cambiato da `aperto`, com'era all'apertura della finestra. */
export function salvaOggetto(
  attuale: Oggetto | undefined,
  tipo: TipoOggetto,
  campi: CampiOggetto,
  copertina?: string | null,
  aperto = attuale,
): Oggetto {
  const prima = campiOggetto(aperto)
  const x: Oggetto = attuale ? { ...attuale } : { tipo, nome: '', eliminato: false, t: 0 }
  let cambiato = !attuale || attuale.eliminato
  const metti = <K extends keyof Oggetto>(k: K, v: Oggetto[K] | undefined) => {
    cambiato = true
    if (v) x[k] = v
    else delete x[k]
  }
  for (const k of ['nome', 'numero', 'gruppo', 'variante', 'note', 'aggiunta'] as const) {
    const v = campi[k].trim()
    if (v !== prima[k]) metti(k, v)
  }
  if (campi.pezzi !== prima.pezzi) metti('pezzi', +campi.pezzi || undefined)
  if (campi.cercato !== prima.cercato) metti('cercato', campi.cercato || undefined)
  if (copertina !== undefined) metti('cop', copertina || undefined)
  return cambiato ? { ...x, eliminato: false, t: dopo(attuale?.t) } : attuale!
}

export const eliminaOggetto = (o: Oggetto, si: boolean): Oggetto => ({ ...o, eliminato: si, t: dopo(o.t) })

/** Entra nella collezione con la data indicata, o torna tra quelli da comprare. */
export function compraOggetto(o: Oggetto, si: boolean, aggiunta?: string): Oggetto {
  const x: Oggetto = { ...o, t: dopo(o.t) }
  delete x.cercato
  delete x.aggiunta
  if (!si) x.cercato = true
  if (aggiunta) x.aggiunta = aggiunta
  return x
}

// ---- elenco incollato ----

const NUMERO = /^(?:n[.°]?\s*)?#?\s*(\d{1,7}(?:-\d{1,2})?)$/i
const pulisci = (t: string) =>
  t
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:|–—-]+|[\s,;:|–—-]+$/g, '')

/**
 * Nome e numero da una riga scritta a mano: "Goku #09", "75192 Millennium Falcon", "Goku; 9"...
 * `null` se non c'è un nome.
 */
export function daRiga(riga: string): { nome: string; numero: string } | null {
  let t = riga.replace(/^\s*(?:[-*•◦]\s+)?(?:\[[ x]\]\s*)?/i, '').trim()
  const esito = (nome: string, numero = '') => (/\p{L}|\d/u.test(nome) ? { nome: pulisci(nome), numero } : null)

  const cancelletto = t.match(/#\s*(\d+(?:-\d+)?)/)
  if (cancelletto) return esito(t.replace(cancelletto[0], ' ').replace(/^\d+[.)]\s+/, ''), cancelletto[1])

  const colonne = t
    .split(/[\t;|]/)
    .map((x) => x.trim())
    .filter(Boolean)
  const i = colonne.findIndex((x) => NUMERO.test(x))
  if (colonne.length > 1 && i >= 0)
    return esito(colonne.filter((_, j) => j !== i).join(' '), colonne[i].match(NUMERO)![1])

  const fine = t.match(/^(.*?\S)(?:\s+|\s*[,:(–—-]\s*)(?:n[.°]?\s*)?(\d{1,7}(?:-\d{1,2})?)\)?$/i)
  const inizio = t.match(/^(\d{1,7}(?:-\d{1,2})?)(?:\s*[.):,–—-]\s*|\s+)(\S.*)$/)
  if (fine && inizio) {
    // "3. Goku 09": il primo numero è solo il posto nell'elenco
    if (/^\d+[.)]\s/.test(t)) return esito(fine[1].replace(/^\d+[.)]\s+/, ''), fine[2])
    return inizio[1].length > fine[2].length ? esito(inizio[2], inizio[1]) : esito(fine[1], fine[2])
  }
  if (fine) return esito(fine[1], fine[2])
  if (inizio) return esito(inizio[2], inizio[1])
  return esito(t)
}

/** I pezzi di un elenco, uno per riga, senza quelli ripetuti o già presenti. */
export function daIncollato(testo: string, presenti: VoceOggetto[]) {
  const nuovi: { nome: string; numero: string }[] = []
  const visti = new Set(presenti.map(([, o]) => impronta(o)))
  let ripetuti = 0
  for (const riga of testo.split(/\r?\n/)) {
    const o = daRiga(riga)
    if (!o) continue
    if (visti.has(impronta(o))) ripetuti++
    else nuovi.push(o)
    visti.add(impronta(o))
  }
  return { nuovi, ripetuti }
}
