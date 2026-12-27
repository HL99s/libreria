import { FILTRI, ordina, ORDINI, parole, trovata, type Ordine } from '../../dominio/ricerca'
import { completa, mancanti, novel } from '../../dominio/serie'
import type { Serie, Voce } from '../../dominio/tipi'

/** Una scelta sola tra queste; le altre si sommano. */
export const STATI = {
  tutte: { nome: 'Tutte', vale: () => true },
  incomplete: { nome: 'Da completare', vale: (s: Serie) => s.usciti > 0 && mancanti(s).length > 0 },
  complete: { nome: 'Complete', vale: completa },
}
export type Stato = keyof typeof STATI

export const TIPI = {
  tutti: { nome: 'Tutti', vale: () => true },
  manga: { nome: 'Manga', vale: (s: Serie) => !novel(s) },
  novel: { nome: 'Novel', vale: novel },
}
export type TipoCercato = keyof typeof TIPI

const scelta = <T extends object>(voci: T, k: string | null, base: keyof T) =>
  k && Object.hasOwn(voci, k) ? (k as keyof T) : base

/** I filtri stanno nell'indirizzo: tornando da una serie si ritrova l'elenco com'era. */
export function leggiFiltri(q: URLSearchParams) {
  return {
    cerca: q.get('cerca') || '',
    stato: scelta(STATI, q.get('stato'), 'tutte'),
    tipo: scelta(TIPI, q.get('tipo'), 'tutti'),
    ordine: scelta(ORDINI, q.get('ordine'), 'titolo') as Ordine,
    speciali: q.has('speciali'),
  }
}
export type Filtri = ReturnType<typeof leggiFiltri>

export function filtra(voci: Voce[], f: Filtri) {
  const p = parole(f.cerca)
  return ordina(
    voci.filter(
      ([, s]) =>
        STATI[f.stato].vale(s) &&
        TIPI[f.tipo].vale(s) &&
        (!f.speciali || FILTRI.speciali.vale(s)) &&
        (!p.length || trovata(s, p)),
    ),
    f.ordine,
  )
}
