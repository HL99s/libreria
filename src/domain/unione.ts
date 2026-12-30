import { MAPPE, type Dati, type Mappa, type Oggetto, type Serie } from './tipi'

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

function unisciSerie(x: Serie, y: Serie): Serie {
  const mx: Partial<Serie> = { ...x }
  const my: Partial<Serie> = { ...y }
  const uniti: Partial<Record<(typeof MAPPE)[number], Mappa>> = {}
  for (const m of MAPPE) {
    delete mx[m]
    delete my[m]
    const u = unisciMappe(x[m], y[m])
    if (m === 'vol' || Object.keys(u).length) uniti[m] = u
  }
  const vinceX = x.t !== y.t ? x.t > y.t : testo(mx) >= testo(my)
  return { ...(vinceX ? mx : my), ...uniti } as Serie
}

/** Un oggetto è una scheda sola: vale quella modificata per ultima. */
function unisciOggetti(a: Record<string, Oggetto> = {}, b: Record<string, Oggetto> = {}) {
  const u = { ...b }
  for (const [id, x] of Object.entries(a)) {
    const y = u[id]
    if (!y || (x.t !== y.t ? x.t > y.t : testo(x) >= testo(y))) u[id] = x
  }
  return u
}

/** Unisce due copie: per la scheda e per ogni singolo volume vale la modifica più recente. */
export function unisci(a: Dati, b: Partial<Dati>): Dati {
  const serie: Dati['serie'] = {}
  for (const id of new Set([...Object.keys(a.serie), ...Object.keys(b.serie || {})])) {
    const x = a.serie[id]
    const y = b.serie?.[id]
    serie[id] = x && y ? unisciSerie(x, y) : (x || y)!
  }
  const oggetti = unisciOggetti(a.oggetti, b.oggetti)
  return { versione: 1, serie, ...(Object.keys(oggetti).length && { oggetti }) }
}
