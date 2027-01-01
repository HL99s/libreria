import { inOrdine, norm } from './testi'
import {
  EDIZIONI_COMUNI,
  MAPPE,
  REGULAR,
  type Dati,
  type Mappa,
  type NomeMappa,
  type Segno,
  type Serie,
  type Voce,
} from './tipi'
import { tipoDi, type Tipo } from './tipoSerie'
import { testo } from './unione'

/** Un momento di sicuro successivo a quello indicato, anche se l'orologio è indietro. */
export const dopo = (t?: number) => Math.max(Date.now(), (t || 0) + 1)

export const attive = (m?: Mappa) => Object.keys(m || {}).filter((k) => m![k][0])
export const dividi = (k: string): [string, string] => {
  const i = k.indexOf('|')
  return [k.slice(0, i), k.slice(i + 1)]
}

/** La regular per prima, poi in ordine alfabetico. */
const perEdizione = (a: string, b: string) => +(b === REGULAR) - +(a === REGULAR) || a.localeCompare(b, 'it')

/** Etichette segnate per un volume; con '' gli extra della serie. */
export const etichette = (m: Mappa | undefined, n: number | '') =>
  attive(m)
    .map(dividi)
    .filter(([x]) => x === String(n))
    .map(([, e]) => e)
    .sort(perEdizione)

export const regolari = (s: Serie) =>
  attive(s.vol)
    .map(Number)
    .sort((a, b) => a - b)

export const edizioni = (s: Serie, n: number) => [...(s.vol[n]?.[0] ? [REGULAR] : []), ...etichette(s.ed, n)]

/**
 * Il nome di un'edizione com'è già scritto per quel volume, posseduto o da comprare, o tra le edizioni comuni:
 * "variant natale" e "Variant Natale" sono la stessa. `tranne` è quella che sta cambiando nome.
 */
export const comeScritta = (s: Serie, n: number, e: string, tranne?: string) =>
  [...edizioni(s, n).filter((x) => x !== tranne), ...etichette(s.cerca, n), ...EDIZIONI_COMUNI].find(
    (x) => norm(x) === norm(e),
  ) || e

/** Volumi posseduti in qualsiasi edizione. */
export const possedute = (s: Serie) =>
  [
    ...new Set([
      ...regolari(s),
      ...attive(s.ed)
        .map((k) => +dividi(k)[0])
        .filter(Boolean),
    ]),
  ].sort((a, b) => a - b)

/** Un box tra gli extra è solo un contenitore: i suoi volumi sono già segnati uno per uno. */
export const contenitore = (extra: string) => /\b(box|cofanetto)\b/i.test(extra)
/** Gli extra che valgono come una copia. */
export const extraContati = (s: Serie) => etichette(s.ed, '').filter((e) => !contenitore(e))
/** Quante copie si hanno: lo stesso volume in due edizioni vale due. Contano anche gli extra, tranne i box. */
export const copie = (s: Serie) => possedute(s).reduce((a, n) => a + edizioni(s, n).length, 0) + extraContati(s).length

/** Il numero più alto tra i volumi posseduti: quanti ne siano usciti davvero l'app non lo sa. */
export const ultimo = (s: Serie) => Math.max(0, ...possedute(s))

/** I volumi saltati, cioè che mancano prima dell'ultimo posseduto. Mai i mezzi (4.5): l'app non sa se esistono. */
export function mancanti(s: Serie) {
  const p = new Set(possedute(s))
  return Array.from({ length: Math.floor(ultimo(s)) }, (_, i) => i + 1).filter((n) => !p.has(n))
}

/**
 * Edizioni di un volume scelte da comprare. Non quelle che si hanno già: possono risultare in entrambe le mappe, se
 * comprate su un dispositivo e scelte su un altro non ancora aggiornato.
 */
export const cercate = (s: Serie, n: number) => etichette(s.cerca, n).filter((e) => !edizioni(s, n).includes(e))

/** [numero, etichetta] da comprare: quelli scelti a mano e, se la serie è seguita, i saltati. */
export function daComprare(s: Serie): [number, string][] {
  const numeri = new Set(attive(s.cerca).map((k) => +dividi(k)[0]))
  const l = [...numeri].flatMap((n) => cercate(s, n).map((e): [number, string] => [n, e]))
  if (seguita(s)) for (const n of mancanti(s)) if (!l.some((x) => x[0] === n)) l.push([n, REGULAR])
  return l.sort((a, b) => a[0] - b[0] || perEdizione(a[1], b[1]))
}

/** La serie come se questi volumi, appena comprati, fossero ancora da comprare. Solo da mostrare, non da salvare. */
export function primaDiComprare(s: Serie, comprati: [number, string][]): Serie {
  const vol = { ...s.vol }
  const ed = { ...s.ed }
  const cerca = { ...s.cerca }
  for (const [n, e] of comprati) {
    if (!edizioni(s, n).includes(e)) continue
    if (e === REGULAR) delete vol[n]
    else delete ed[n + '|' + e]
    cerca[n + '|' + e] = [1, 0]
  }
  return { ...s, vol, ed, cerca }
}

/** Il numero più alto tra i volumi posseduti e quelli da comprare, senza i mezzi: dopo il 4.5 viene il 5. */
export const ultimoSegnato = (s: Serie) => Math.floor(Math.max(ultimo(s), ...daComprare(s).map(([n]) => n)))

/** I numeri della griglia: tutti gli interi fino all'ultimo segnato, e i mezzi solo se si hanno o sono da comprare. */
export function numeriInGriglia(s: Serie): number[] {
  const interi = Array.from({ length: ultimoSegnato(s) }, (_, i) => i + 1)
  const segnati = [...possedute(s), ...daComprare(s).map(([n]) => n)]
  return [...new Set([...interi, ...segnati])].sort((a, b) => a - b)
}

/** Da un volume all'altro: un mezzo c'è solo se è scritto, come primo o come ultimo. */
export function intervallo(primo: number, ultimo: number): number[] {
  if (!(primo > 0) || ultimo < primo) return []
  const da = Math.ceil(primo)
  const interi = Array.from({ length: Math.max(0, Math.floor(ultimo) - da + 1) }, (_, i) => da + i)
  return [...new Set([primo, ...interi, ultimo])]
}

/** Le serie non eliminate, tutte o di una collezione, in ordine di titolo. */
export const elenco = (d: Dati, tipo?: Tipo): Voce[] =>
  Object.entries(d.serie)
    .filter(([, s]) => !s.eliminata && (!tipo || tipoDi(s) === tipo))
    .sort((a, b) => a[1].titolo.localeCompare(b[1].titolo, 'it', { numeric: true }))

/** Lo decide solo l'utente, anche se la numerazione ha dei buchi. Senza volumi non ha senso dirlo. */
export const completa = (s: Serie) => s.conclusa && ultimo(s) > 0
/** Quelle che l'utente sta raccogliendo, non tutte le incomplete. */
export const seguita = (s: Serie) => !!s.segui && !completa(s)
export const haSpeciali = (s: Serie) => attive(s.ed).some((k) => k[0] !== '|')

/** Quando è entrato ciò che si possiede: dopo un "Annulla" non è il momento dell'ultima modifica. */
export const entrato = (v: Segno) => v[2] ?? v[1]

/** Momento in cui è entrato il volume, in qualsiasi edizione. */
export function aggiuntoIl(s: Serie, n: number): number | null {
  const t = [
    s.vol[n],
    ...Object.keys(s.ed || {})
      .filter((k) => dividi(k)[0] === String(n))
      .map((k) => s.ed![k]),
  ]
    .filter((v) => v?.[0])
    .map(entrato)
  return t.length ? Math.min(...t) : null
}

// ---- modifiche: restituiscono sempre una serie nuova ----

/** `da` = quando era già entrato, per non farlo risultare aggiunto oggi. */
function metti(s: Serie, mappa: NomeMappa, k: string | number, si: boolean, da?: number): Serie {
  const v = s[mappa]?.[k]
  if (!!v?.[0] === si) return s
  const segno: Segno = si ? [1, dopo(v?.[1])] : [0, dopo(v?.[1])]
  if (si && da !== undefined) segno.push(da)
  return { ...s, [mappa]: { ...s[mappa], [k]: segno } }
}
const possiedi = (s: Serie, n: number, e: string, si: boolean) =>
  e === REGULAR ? metti(s, 'vol', n, si) : metti(s, 'ed', n + '|' + e, si)

export function compra(s: Serie, n: number, e: string) {
  return metti(possiedi(s, n, e, true), 'cerca', n + '|' + e, false)
}
/** Mette tra quelli da comprare l'edizione di un volume, se non la si ha già. */
export const voglia = (s: Serie, n: number, e: string) =>
  edizioni(s, n).includes(e) ? s : metti(s, 'cerca', n + '|' + e, true)
export const nonVoglia = (s: Serie, n: number, e: string) => metti(s, 'cerca', n + '|' + e, false)

export const segnaExtra = (s: Serie, e: string, si: boolean) => metti(s, 'ed', '|' + e, si)

/**
 * Cambia nome a un'edizione, o a un extra se `n` è ''. Il nome nuovo tiene la data di quello vecchio. Se il nome nuovo era da comprare, ora si ha.
 */
export function rinomina(s: Serie, n: number | '', da: string, a: string): Serie {
  const vecchio = s.ed?.[n + '|' + da]
  if (da === a || !vecchio?.[0]) return s
  const [mappa, k]: [NomeMappa, string] = n && a === REGULAR ? ['vol', String(n)] : ['ed', n + '|' + a]
  let x = metti(s, 'ed', n + '|' + da, false)
  if (n) x = nonVoglia(x, n, a)
  return metti(x, mappa, k, true, entrato(vecchio))
}

/** Toglie un'edizione. Se era l'unica di quel volume, la serie non è più completa. */
export function togli(s: Serie, n: number, e: string): Serie {
  const x = possiedi(s, n, e, false)
  return x.conclusa && x !== s && !edizioni(x, n).length ? { ...x, conclusa: false, t: dopo(x.t) } : x
}

/**
 * Annulla la modifica che ha portato i volumi da `prima` a `dopo_`. Tocca solo quelli cambiati e con un momento nuovo:
 * rimettere la serie di prima cancellerebbe ciò che è arrivato nel frattempo, e un altro dispositivo la rifarebbe.
 * Ciò che torna nella collezione tiene la data che aveva.
 */
export function annullaVolumi(attuale: Serie, prima: Serie, dopo_: Serie): Serie {
  let x = attuale
  for (const m of MAPPE)
    for (const [k, si] of differenze(attive(dopo_[m]), attive(prima[m])))
      x = metti(x, m, k, si, si && m !== 'cerca' ? entrato(prima[m]![k]) : undefined)
  if (prima.conclusa !== dopo_.conclusa) x = { ...x, conclusa: prima.conclusa, t: dopo(x.t) }
  return x
}

export const elimina = (s: Serie, si: boolean): Serie => ({ ...s, eliminata: si, t: dopo(s.t) })

/** Voci aggiunte e tolte passando da `prima` a `dopo`. */
function differenze<T>(prima: Iterable<T>, dopo: Iterable<T>): [T, boolean][] {
  const a = new Set(prima)
  const b = new Set(dopo)
  return [...new Set([...a, ...b])].filter((x) => a.has(x) !== b.has(x)).map((x) => [x, b.has(x)])
}

export interface CampiSerie {
  titolo: string
  altri: string
  editore: string
  target: string
  generi: string[]
  aggiunta: string
  posseduti: Set<number>
  conclusa: boolean
  segui: boolean
  /** undefined = invariata, null = tolta, altrimenti il nome del file nuovo. */
  copertina?: string | null
}
/** I campi della scheda come si presentano all'apertura; vuoti senza una serie. */
export const campiDi = (s?: Serie): CampiSerie => ({
  titolo: s?.titolo || '',
  altri: s?.altri || '',
  editore: s?.editore || '',
  target: s?.target || '',
  generi: inOrdine(s?.generi || []),
  aggiunta: s?.aggiunta || '',
  posseduti: new Set(s && regolari(s)),
  conclusa: !!s?.conclusa,
  segui: !!s?.segui,
})

/**
 * `aperta` = la serie com'era quando si è aperta la finestra: si applica solo ciò che è cambiato da allora,
 * così non si annullano le modifiche arrivate nel frattempo da altri dispositivi.
 */
export function salvaSerie(attuale: Serie | undefined, campi: CampiSerie, aperta = attuale): Serie {
  const { posseduti, copertina, ...scheda } = campi
  // non `campiDi()` per una serie nuova: i campi vuoti sembrerebbero invariati e non verrebbero scritti
  const prima = aperta && campiDi(aperta)
  const nuovi: Partial<Serie> = prima
    ? Object.fromEntries(Object.entries(scheda).filter(([k, v]) => testo(v) !== testo(prima[k as keyof typeof scheda])))
    : scheda
  let x = { ...(attuale || { vol: {} }), ...nuovi } as Serie
  if (copertina !== undefined) {
    delete x.copOr
    if (copertina) x.cop = copertina
    else delete x.cop
  }
  if (!attuale || attuale.eliminata || copertina !== undefined || Object.keys(nuovi).length)
    x = { ...x, eliminata: false, t: dopo(attuale?.t) }
  for (const [n, si] of differenze(prima?.posseduti || [], posseduti)) x = metti(x, 'vol', n, si)
  return x
}
