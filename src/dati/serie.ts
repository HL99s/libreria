import { daElenco, oggi } from './testi'
import { REGULAR, type Dati, type Mappa, type NomeMappa, type Serie, type Voce } from './tipi'

/** Un momento di sicuro successivo a quello indicato, anche se l'orologio è indietro. */
export const dopo = (t?: number) => Math.max(Date.now(), (t || 0) + 1)

export const attive = (m?: Mappa) => Object.keys(m || {}).filter((k) => m![k][0])
export const dividi = (k: string): [string, string] => {
  const i = k.indexOf('|')
  return [k.slice(0, i), k.slice(i + 1)]
}

/** Etichette segnate per un volume; con '' gli extra della serie. */
export const etichette = (m: Mappa | undefined, n: number | '') =>
  attive(m)
    .map(dividi)
    .filter(([x]) => x === String(n))
    .map(([, e]) => e)
    .sort((a, b) => +(b === REGULAR) - +(a === REGULAR) || a.localeCompare(b, 'it'))

export const regolari = (s: Serie) =>
  attive(s.vol)
    .map(Number)
    .sort((a, b) => a - b)

export const edizioni = (s: Serie, n: number) => [...(s.vol[n]?.[0] ? [REGULAR] : []), ...etichette(s.ed, n)]

/** Volumi posseduti in qualsiasi edizione. */
export const possedute = (s: Serie) =>
  [...new Set([...regolari(s), ...attive(s.ed).map((k) => +dividi(k)[0]).filter(Boolean)])].sort((a, b) => a - b)

/** Il prossimo volume conta come uscito quando arriva la sua data. */
export const usciti = (s: Serie) =>
  Math.max(s.usciti + (s.prossima && s.prossima <= oggi() ? 1 : 0), 0, ...possedute(s))

export function mancanti(s: Serie) {
  const p = new Set(possedute(s))
  return Array.from({ length: usciti(s) }, (_, i) => i + 1).filter((n) => !p.has(n))
}

/** [numero, etichetta] da comprare: quelli scelti a mano e, se la serie è seguita, i mancanti. */
export function daComprare(s: Serie): [number, string][] {
  const l = attive(s.cerca)
    .map(dividi)
    .map(([n, e]): [number, string] => [+n, e])
  if (s.segui) for (const n of mancanti(s)) if (!l.some((x) => x[0] === n)) l.push([n, REGULAR])
  return l.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'it'))
}

export const elenco = (d: Dati): Voce[] =>
  Object.entries(d.serie)
    .filter(([, s]) => !s.eliminata)
    .sort((a, b) => a[1].titolo.localeCompare(b[1].titolo, 'it', { numeric: true }))

export const novel = (s: Serie) => /\bnovel\b/i.test(s.titolo)
export const completa = (s: Serie) => s.conclusa && usciti(s) > 0 && !mancanti(s).length
export const haSpeciali = (s: Serie) => attive(s.ed).some((k) => k[0] !== '|')

/** Momento in cui è entrato il volume, in qualsiasi edizione. */
export function aggiuntoIl(s: Serie, n: number): number | null {
  const t = [s.vol[n], ...Object.keys(s.ed || {}).filter((k) => dividi(k)[0] === String(n)).map((k) => s.ed![k])]
    .filter((v) => v?.[0])
    .map((v) => v[1])
  return t.length ? Math.min(...t) : null
}

// ---- modifiche: restituiscono sempre una serie nuova ----

function metti(s: Serie, mappa: NomeMappa, k: string | number, si: boolean): Serie {
  const v = s[mappa]?.[k]
  if (!!v?.[0] === si) return s
  return { ...s, [mappa]: { ...s[mappa], [k]: [si ? 1 : 0, dopo(v?.[1])] } }
}
const possiedi = (s: Serie, n: number, e: string, si: boolean) =>
  e === REGULAR ? metti(s, 'vol', n, si) : metti(s, 'ed', n + '|' + e, si)

export function compra(s: Serie, n: number, e: string) {
  return metti(possiedi(s, n, e, true), 'cerca', n + '|' + e, false)
}
/** Annulla `compra`; `scelto` = era stato messo a mano tra i volumi da comprare. */
export function annullaCompra(s: Serie, n: number, e: string, scelto: boolean) {
  const x = possiedi(s, n, e, false)
  return scelto ? metti(x, 'cerca', n + '|' + e, true) : x
}

export const elimina = (s: Serie, si: boolean): Serie => ({ ...s, eliminata: si, t: dopo(s.t) })

export interface CampiVolume {
  ho: string
  voglio: string
}
/** `nuovo` = aggiunto con "+": se il volume c'è già non si toglie nulla. */
export function salvaVolume(s: Serie, n: number, campi: CampiVolume, nuovo: boolean): Serie {
  const ho = daElenco(campi.ho)
  const voglio = daElenco(campi.voglio).filter((e) => !ho.includes(e))
  let x = s
  for (const e of new Set([...ho, ...edizioni(s, n)])) if (!nuovo || ho.includes(e)) x = possiedi(x, n, e, ho.includes(e))
  for (const e of new Set([...voglio, ...etichette(s.cerca, n)]))
    if (!nuovo || voglio.includes(e) || ho.includes(e)) x = metti(x, 'cerca', n + '|' + e, voglio.includes(e))
  return x
}

export interface CampiSerie {
  titolo: string
  altri: string
  editore: string
  aggiunta: string
  usciti: number
  posseduti: Set<number>
  extra: string
  prossima: string
  conclusa: boolean
  segui: boolean
  /** undefined = invariata, null = tolta, altrimenti il nome del file nuovo. */
  copertina?: string | null
}
export function salvaSerie(prima: Serie | undefined, campi: CampiSerie): Serie {
  const { posseduti, extra, copertina, ...resto } = campi
  let x: Serie = {
    ...(prima || { vol: {} }),
    ...resto,
    usciti: campi.usciti ? Math.max(campi.usciti, ...posseduti) : 0,
    eliminata: false,
    t: dopo(prima?.t),
  }
  if (copertina !== undefined) {
    delete x.copOr
    if (copertina) x.cop = copertina
    else delete x.cop
  }
  for (const n of new Set([...posseduti, ...(prima ? regolari(prima) : [])])) x = metti(x, 'vol', n, posseduti.has(n))
  const nuovi = daElenco(extra)
  for (const e of new Set([...nuovi, ...etichette(prima?.ed, '')])) x = metti(x, 'ed', '|' + e, nuovi.includes(e))
  return x
}
