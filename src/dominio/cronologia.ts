import { attive, contenitore, dividi, entrato, regolari } from './serie'
import { giorno } from './testi'
import { REGULAR, type Serie, type Voce } from './tipi'

interface Aggiunta {
  id: string
  s: Serie
  /** '' per gli extra. */
  n: number | ''
  e: string
  t: number
}

/** Tutto ciò che si possiede, con la data in cui è entrato, diviso tra ciò che si è aggiunto e ciò che si è importato. */
function aggiunte(voci: Voce[]) {
  const tutte = voci.flatMap(([id, s]): Aggiunta[] => [
    ...regolari(s).map((n) => ({ id, s, n, e: REGULAR, t: entrato(s.vol[n]) })),
    ...attive(s.ed).map((k) => {
      const [n, e] = dividi(k)
      return { id, s, n: n ? +n : ('' as const), e, t: entrato(s.ed![k]) }
    }),
  ])
  // più serie nello stesso istante sono un'importazione: la data non dice quando sono entrate davvero
  const istanti = new Map<number, Set<string>>()
  for (const { id, t } of tutte) istanti.set(t, (istanti.get(t) || new Set<string>()).add(id))
  const importata = (a: Aggiunta) => istanti.get(a.t)!.size > 1
  return { aggiunte: tutte.filter((a) => !importata(a)), importate: tutte.filter(importata) }
}

/** Ciò che è entrato in un giorno per una serie. */
export interface Gruppo {
  id: string
  s: Serie
  regular: number[]
  speciali: [number, string][]
  extra: string[]
}
export interface Mese {
  /** AAAA-MM */
  mese: string
  /** Contate come sulle copertine: ogni edizione vale una, i box degli extra nessuna. */
  copie: number
  giorni: { giorno: string; serie: Gruppo[] }[]
}

/** Dal più recente al più vecchio. `iniziali` = le copie importate tutte insieme. */
export function cronologia(voci: Voce[]): { mesi: Mese[]; iniziali: number } {
  const x = aggiunte(voci)
  const vale = (a: Aggiunta) => (a.n || !contenitore(a.e) ? 1 : 0)
  const mesi: Mese[] = []
  for (const a of x.aggiunte.sort((p, q) => q.t - p.t)) {
    const g = giorno(a.t)
    let mese = mesi.at(-1)
    if (mese?.mese !== g.slice(0, 7)) mesi.push((mese = { mese: g.slice(0, 7), copie: 0, giorni: [] }))
    let oggi = mese.giorni.at(-1)
    if (oggi?.giorno !== g) mese.giorni.push((oggi = { giorno: g, serie: [] }))
    let gruppo = oggi.serie.find((y) => y.id === a.id)
    if (!gruppo) oggi.serie.push((gruppo = { id: a.id, s: a.s, regular: [], speciali: [], extra: [] }))
    if (!a.n) gruppo.extra.push(a.e)
    else if (a.e === REGULAR) gruppo.regular.push(a.n)
    else gruppo.speciali.push([a.n, a.e])
    mese.copie += vale(a)
  }
  for (const { serie } of mesi.flatMap((m) => m.giorni))
    for (const g of serie) {
      g.regular.sort((p, q) => p - q)
      g.speciali.sort((p, q) => p[0] - q[0] || p[1].localeCompare(q[1], 'it'))
      g.extra.sort((p, q) => p.localeCompare(q, 'it'))
    }
  return { mesi, iniziali: x.importate.reduce((n, a) => n + vale(a), 0) }
}
