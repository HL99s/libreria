import { MAPPE, type Dati, type Mappa, type NomeMappa, type Oggetto, type Serie } from './tipi'

/** JSON con chiavi ordinate: due copie uguali danno lo stesso testo. */
export function testo(x: unknown, rientro = ''): string {
  if (Array.isArray(x) || x === null || typeof x !== 'object') return JSON.stringify(x)
  const o = x as Record<string, unknown>
  const d = rientro + ' '
  const k = Object.keys(o)
    .filter((i) => o[i] !== undefined)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  return k.length
    ? '{\n' + k.map((i) => d + JSON.stringify(i) + ': ' + testo(o[i], d)).join(',\n') + '\n' + rientro + '}'
    : '{}'
}

function unisciMappe(a: Mappa = {}, b: Mappa = {}): Mappa {
  const u = { ...b }
  for (const n in a) if (!u[n] || a[n][1] > u[n][1] || (a[n][1] === u[n][1] && a[n][0] > u[n][0])) u[n] = a[n]
  return u
}

/** Una serie senza i volumi e le altre edizioni, che si uniscono uno per uno. */
type Scheda = Omit<Serie, NomeMappa>
/** Le schede com'erano su GitHub l'ultima volta che questo dispositivo le ha viste. */
export interface Base {
  serie: Record<string, Scheda>
  oggetti?: Record<string, Oggetto>
}

function scheda(s: Serie): Scheda {
  const x: Partial<Serie> = { ...s }
  for (const m of MAPPE) delete x[m]
  return x as Scheda
}
export const baseDi = (d: Dati): Base => ({
  serie: Object.fromEntries(Object.entries(d.serie).map(([id, s]) => [id, scheda(s)])),
  ...(d.oggetti && { oggetti: d.oggetti }),
})

/** `t` lo ha sempre chi vince; se una voce eliminata resta tale lo decide l'ultima modifica, non il confronto. */
const NON_CONFRONTATI = ['t', 'eliminata', 'eliminato']

/**
 * Vale la scheda modificata per ultima. Dell'altra si tengono i campi che ha cambiato solo lei: lo si sa da `base`,
 * senza la quale la più recente vale per intero. Il risultato ha un momento nuovo, così vince su entrambe ovunque.
 */
function unisciSchede<T extends { t: number }>(x: T, y: T, base?: T): T {
  const [vince, perde] = (x.t !== y.t ? x.t > y.t : testo(x) >= testo(y)) ? [x, y] : [y, x]
  // `perde` non è cambiata da allora: ciò che ha di diverso è solo vecchio
  if (!base || perde.t <= base.t) return vince
  const campo = (s: T, k: string) => s[k as keyof T]
  const cambiati = [...new Set([...Object.keys(base), ...Object.keys(perde)])].filter(
    (k) =>
      !NON_CONFRONTATI.includes(k) &&
      testo(campo(vince, k)) === testo(campo(base, k)) &&
      testo(campo(perde, k)) !== testo(campo(base, k)),
  )
  if (!cambiati.length) return vince
  const u = { ...vince, t: vince.t + 1 }
  for (const k of cambiati as (keyof T)[]) {
    if (perde[k] === undefined) delete u[k]
    else u[k] = perde[k]
  }
  return u
}

function unisciSerie(x: Serie, y: Serie, base?: Scheda): Serie {
  const uniti: Partial<Record<NomeMappa, Mappa>> = {}
  for (const m of MAPPE) {
    const u = unisciMappe(x[m], y[m])
    if (m === 'vol' || Object.keys(u).length) uniti[m] = u
  }
  return { ...unisciSchede(scheda(x), scheda(y), base), ...uniti } as Serie
}

function unisciOggetti(
  a: Record<string, Oggetto> = {},
  b: Record<string, Oggetto> = {},
  base: Record<string, Oggetto> = {},
) {
  const u = { ...b }
  for (const [id, x] of Object.entries(a)) u[id] = u[id] ? unisciSchede(x, u[id], base[id]) : x
  return u
}

/**
 * Unisce due copie: per ogni campo della scheda e per ogni singolo volume vale la modifica più recente. Senza `base`
 * non si sa chi ha cambiato quale campo, e vale tutta la scheda più recente.
 */
export function unisci(a: Dati, b: Partial<Dati>, base?: Base): Dati {
  const serie: Dati['serie'] = {}
  for (const id of new Set([...Object.keys(a.serie), ...Object.keys(b.serie || {})])) {
    const x = a.serie[id]
    const y = b.serie?.[id]
    serie[id] = x && y ? unisciSerie(x, y, base?.serie[id]) : (x || y)!
  }
  const oggetti = unisciOggetti(a.oggetti, b.oggetti, base?.oggetti)
  return { versione: 1, serie, ...(Object.keys(oggetti).length && { oggetti }) }
}
