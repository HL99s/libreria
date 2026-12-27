import { daElenco } from './testi'
import { MAPPE, REGULAR, type Dati, type Mappa, type NomeMappa, type Serie, type Voce } from './tipi'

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
  [
    ...new Set([
      ...regolari(s),
      ...attive(s.ed)
        .map((k) => +dividi(k)[0])
        .filter(Boolean),
    ]),
  ].sort((a, b) => a - b)

/** Il numero più alto tra i volumi posseduti: quanti ne siano usciti davvero l'app non lo sa. */
export const ultimo = (s: Serie) => Math.max(0, ...possedute(s))

/** I volumi saltati, cioè che mancano prima dell'ultimo posseduto. */
export function mancanti(s: Serie) {
  const p = new Set(possedute(s))
  return Array.from({ length: ultimo(s) }, (_, i) => i + 1).filter((n) => !p.has(n))
}

/** [numero, etichetta] da comprare: quelli scelti a mano e, se la serie è seguita, i saltati. */
export function daComprare(s: Serie): [number, string][] {
  const l = attive(s.cerca)
    .map(dividi)
    .map(([n, e]): [number, string] => [+n, e])
  if (seguita(s)) for (const n of mancanti(s)) if (!l.some((x) => x[0] === n)) l.push([n, REGULAR])
  return l.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'it'))
}

/** Il numero più alto tra i volumi posseduti e quelli da comprare. */
export const ultimoSegnato = (s: Serie) => Math.max(ultimo(s), ...daComprare(s).map(([n]) => n))

export const elenco = (d: Dati): Voce[] =>
  Object.entries(d.serie)
    .filter(([, s]) => !s.eliminata)
    .sort((a, b) => a[1].titolo.localeCompare(b[1].titolo, 'it', { numeric: true }))

/** Lo dice il finale del titolo, non la parola in sé: vedi `tipo.ts`. */
export const novel = (s: Serie) => /\(novel\)\s*$/i.test(s.titolo)
/** Lo decide solo l'utente, anche se la numerazione ha dei buchi. Senza volumi non ha senso dirlo. */
export const completa = (s: Serie) => s.conclusa && ultimo(s) > 0
/** Quelle che l'utente sta raccogliendo, non tutte le incomplete. */
export const seguita = (s: Serie) => !!s.segui && !completa(s)
export const haSpeciali = (s: Serie) => attive(s.ed).some((k) => k[0] !== '|')

/** Momento in cui è entrato il volume, in qualsiasi edizione. */
export function aggiuntoIl(s: Serie, n: number): number | null {
  const t = [
    s.vol[n],
    ...Object.keys(s.ed || {})
      .filter((k) => dividi(k)[0] === String(n))
      .map((k) => s.ed![k]),
  ]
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
/** Mette tra quelli da comprare l'edizione di un volume, se non la si ha già. */
export const voglia = (s: Serie, n: number, e: string) =>
  edizioni(s, n).includes(e) ? s : metti(s, 'cerca', n + '|' + e, true)

/**
 * Annulla la modifica che ha portato i volumi da `prima` a `dopo_`. Tocca solo quelli cambiati e con un momento nuovo:
 * rimettere la serie di prima cancellerebbe ciò che è arrivato nel frattempo, e un altro dispositivo la rifarebbe.
 */
export function annullaVolumi(attuale: Serie, prima: Serie, dopo_: Serie): Serie {
  let x = attuale
  for (const m of MAPPE) for (const [k, si] of differenze(attive(dopo_[m]), attive(prima[m]))) x = metti(x, m, k, si)
  if (prima.conclusa !== dopo_.conclusa) x = { ...x, conclusa: prima.conclusa, t: dopo(x.t) }
  return x
}

export const elimina = (s: Serie, si: boolean): Serie => ({ ...s, eliminata: si, t: dopo(s.t) })

// Le due funzioni qui sotto ricevono anche `aperta`, la serie com'era quando si è aperta la finestra:
// applicano solo ciò che è cambiato da allora, così non annullano le modifiche arrivate nel frattempo da altri dispositivi.

/** Voci aggiunte e tolte passando da `prima` a `dopo`. */
function differenze<T>(prima: Iterable<T>, dopo: Iterable<T>): [T, boolean][] {
  const a = new Set(prima)
  const b = new Set(dopo)
  return [...new Set([...a, ...b])].filter((x) => a.has(x) !== b.has(x)).map((x) => [x, b.has(x)])
}

export interface CampiVolume {
  ho: string
  voglio: string
}
/** `nuovo` = aggiunto con "+": se il volume c'è già non si toglie nulla. */
export function salvaVolume(s: Serie, n: number, campi: CampiVolume, nuovo: boolean, aperta = s): Serie {
  const ho = daElenco(campi.ho)
  const voglio = daElenco(campi.voglio).filter((e) => !ho.includes(e))
  let x = s
  for (const [e, si] of differenze(nuovo ? [] : edizioni(aperta, n), ho)) x = possiedi(x, n, e, si)
  for (const [e, si] of differenze(nuovo ? [] : etichette(aperta.cerca, n), voglio))
    x = metti(x, 'cerca', n + '|' + e, si)
  for (const e of ho) x = metti(x, 'cerca', n + '|' + e, false)
  // senza più quel volume la serie non è completa
  if (x.conclusa && edizioni(s, n).length && !edizioni(x, n).length) x = { ...x, conclusa: false, t: dopo(x.t) }
  return x
}

/** Toglie il volume in tutte le edizioni che si vedevano in `aperta`. */
export const togli = (s: Serie, n: number, aperta = s) =>
  salvaVolume(s, n, { ho: '', voglio: etichette(aperta.cerca, n).join(',') }, false, aperta)

export interface CampiSerie {
  titolo: string
  altri: string
  editore: string
  aggiunta: string
  posseduti: Set<number>
  extra: string
  conclusa: boolean
  segui: boolean
  /** undefined = invariata, null = tolta, altrimenti il nome del file nuovo. */
  copertina?: string | null
}
/** I campi della scheda come si presentano all'apertura. */
export function campiDi(s: Serie): CampiSerie {
  return {
    titolo: s.titolo,
    altri: s.altri || '',
    editore: s.editore || '',
    aggiunta: s.aggiunta || '',
    posseduti: new Set(regolari(s)),
    extra: etichette(s.ed, '').join(', '),
    conclusa: s.conclusa,
    segui: !!s.segui,
  }
}

export function salvaSerie(attuale: Serie | undefined, campi: CampiSerie, aperta = attuale): Serie {
  const { posseduti, extra, copertina, ...scheda } = campi
  const prima = aperta && campiDi(aperta)
  const nuovi: Partial<Serie> = prima
    ? Object.fromEntries(Object.entries(scheda).filter(([k, v]) => v !== prima[k as keyof typeof scheda]))
    : scheda
  let x = { ...(attuale || { vol: {}, usciti: 0, prossima: '' }), ...nuovi } as Serie
  if (copertina !== undefined) {
    delete x.copOr
    if (copertina) x.cop = copertina
    else delete x.cop
  }
  if (!attuale || attuale.eliminata || copertina !== undefined || Object.keys(nuovi).length)
    x = { ...x, eliminata: false, t: dopo(attuale?.t) }
  for (const [n, si] of differenze(prima?.posseduti || [], posseduti)) x = metti(x, 'vol', n, si)
  for (const [e, si] of differenze(daElenco(prima?.extra || ''), daElenco(extra))) x = metti(x, 'ed', '|' + e, si)
  return x
}
