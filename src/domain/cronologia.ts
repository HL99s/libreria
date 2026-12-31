import { attive, contenitore, dividi, entrato, regolari } from './serie'
import { giorno } from './testi'
import { posseduto, type VoceOggetto } from './oggetti'
import { REGULAR, type Serie, type TipoOggetto, type Voce } from './tipi'

/** Il giorno in cui Funko e LEGO sono stati caricati tutti insieme: come per i volumi, non dice quando sono entrati. */
const CARICAMENTO = '2026-12-28'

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
export interface Quanti {
  /** Contate come sulle copertine: ogni edizione vale una, i box degli extra nessuna. */
  copie: number
  /** Quanti Funko e LEGO. */
  oggetti: Record<TipoOggetto, number>
}
export interface Mese extends Quanti {
  /** AAAA-MM */
  mese: string
  giorni: Giorno[]
}
interface Giorno {
  giorno: string
  copie: number
  serie: Gruppo[]
  oggetti: VoceOggetto[]
}

/**
 * Dal più recente al più vecchio. `iniziali` = ciò che è stato importato tutto insieme.
 * I Funko e i LEGO hanno solo il giorno; quelli senza data non si mostrano.
 */
export function cronologia(voci: Voce[], oggetti: VoceOggetto[] = []): { mesi: Mese[]; iniziali: Quanti } {
  const x = aggiunte(voci)
  const vale = (a: Aggiunta) => (a.n || !contenitore(a.e) ? 1 : 0)
  const giorni = new Map<string, Giorno>()
  const delGiorno = (g: string) => {
    if (!giorni.has(g)) giorni.set(g, { giorno: g, copie: 0, serie: [], oggetti: [] })
    return giorni.get(g)!
  }
  for (const a of x.aggiunte.sort((p, q) => q.t - p.t)) {
    const oggi = delGiorno(giorno(a.t))
    let gruppo = oggi.serie.find((y) => y.id === a.id)
    if (!gruppo) oggi.serie.push((gruppo = { id: a.id, s: a.s, regular: [], speciali: [], extra: [] }))
    if (!a.n) gruppo.extra.push(a.e)
    else if (a.e === REGULAR) gruppo.regular.push(a.n)
    else gruppo.speciali.push([a.n, a.e])
    oggi.copie += vale(a)
  }
  const iniziali: Quanti = { copie: x.importate.reduce((n, a) => n + vale(a), 0), oggetti: { funko: 0, lego: 0 } }
  for (const v of oggetti) {
    const { aggiunta, tipo } = v[1]
    if (!aggiunta || !posseduto(v[1])) continue
    if (aggiunta === CARICAMENTO) iniziali.oggetti[tipo]++
    else delGiorno(aggiunta).oggetti.push(v)
  }
  for (const { serie } of giorni.values())
    for (const g of serie) {
      g.regular.sort((p, q) => p - q)
      g.speciali.sort((p, q) => p[0] - q[0] || p[1].localeCompare(q[1], 'it'))
      g.extra.sort((p, q) => p.localeCompare(q, 'it'))
    }
  const mesi: Mese[] = []
  for (const g of [...giorni.values()].sort((p, q) => q.giorno.localeCompare(p.giorno))) {
    const nome = g.giorno.slice(0, 7)
    let mese = mesi.at(-1)
    if (mese?.mese !== nome) mesi.push((mese = { mese: nome, copie: 0, oggetti: { funko: 0, lego: 0 }, giorni: [] }))
    mese.giorni.push(g)
    mese.copie += g.copie
    for (const [, o] of g.oggetti) mese.oggetti[o.tipo]++
  }
  return { mesi, iniziali }
}
