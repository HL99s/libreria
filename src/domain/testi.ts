export const norm = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // l'iPhone scrive l'apostrofo curvo
    .replace(/[\u2018\u2019\u02bc\u0060\u00b4]/g, "'")

/** "L'attacco 7" -> "l-attacco-7": solo lettere, cifre e trattini, per i nomi dei file. */
export const perFile = (t: string) =>
  norm(t)
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-|-$/g, '') || 'foto'

/** AAAA-MM-GG nel fuso del dispositivo. */
export const giorno = (t: number | Date = Date.now()) => new Date(t).toLocaleDateString('sv')
export const oggi = () => giorno()

export const dataEstesa = (d: string) =>
  new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })

/** "1-3, 7" -> {1,2,3,7}; null se non si capisce. */
export function daTesto(t: string): Set<number> | null {
  const v = new Set<number>()
  for (const p of t
    .replace(/\s*[-–]\s*/g, '-')
    .split(/[,;\s]+/)
    .filter(Boolean)) {
    const m = p.match(/^(\d{1,3})(?:-(\d{1,3}))?$/)
    if (!m) return null
    const a = +m[1]
    const b = +(m[2] || m[1])
    if (a < 1 || b < a) return null
    for (let n = a; n <= b; n++) v.add(n)
  }
  return v
}

/** [1,2,3,7] -> "1-3, 7" */
export function inTesto(v: number[]): string {
  const r: [number, number][] = []
  for (const n of v) {
    const u = r[r.length - 1]
    if (u && u[1] === n - 1) u[1] = n
    else r.push([n, n])
  }
  return r.map(([a, b]) => (a === b ? a : a + '-' + b)).join(', ')
}

/** "variant, box" -> ['Variant','Box']: iniziale maiuscola, niente doppioni. */
export function daElenco(t: string): string[] {
  const v = new Map<string, string>()
  for (const pezzo of t.split(',')) {
    const e = pezzo.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()
    if (e && !v.has(norm(e))) v.set(norm(e), e[0].toUpperCase() + e.slice(1))
  }
  return [...v.values()]
}

/** "al 5", ma "all'8" e "all'11", perché si leggono con una vocale all'inizio. */
export const alNumero = (n: number) => (/^(1|11|8|8\d|8\d\d)$/.test(String(n)) ? "all'" : 'al ') + n
