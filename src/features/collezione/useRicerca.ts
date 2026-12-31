import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { ORDINI_OGGETTI, type OrdineOggetti } from '../../domain/oggetti'
import { GENERI, TARGET } from '../../domain/generi'
import { ALTRI_FILTRI, ORDINI, STATI, type Filtri, type Ordine } from '../../domain/ricerca'
import { deposito } from '../../services/deposito'
import { ordineOggettiSalvato, ordineSalvato } from '../../services/dispositivo'

const scelta = <T extends object>(voci: T, k: string | null, base: keyof T) =>
  k && Object.hasOwn(voci, k) ? (k as keyof T) : base

const traQueste = (elenco: string[], v: string | null) => (v && elenco.includes(v) ? v : '')

/** Indirizzo dell'ultima collezione aperta, con ricerca e filtri: ci si torna passando da un'altra pagina. */
export const ultimaCollezione = deposito('/')

function useIndirizzo() {
  const { pathname } = useLocation()
  const [indirizzo, setIndirizzo] = useSearchParams()
  // l'indirizzo cambia con un attimo di ritardo: se i campi dipendessero da lui, scrivendo in fretta si perderebbero lettere
  const [query, setQuery] = useState(indirizzo)
  const testo = query.toString()
  useEffect(() => ultimaCollezione.set(pathname + (testo && '?' + testo)), [pathname, testo])

  function cambia(q: URLSearchParams) {
    setQuery(q)
    // non aggiunge passi alla cronologia: "Indietro" non deve ripercorrere i filtri
    setIndirizzo(q, { replace: true, preventScrollReset: true })
  }
  /** `null` toglie il filtro. */
  function imposta(nome: string, valore: string | null) {
    const q = new URLSearchParams(query)
    if (valore) q.set(nome, valore)
    else q.delete(nome)
    cambia(q)
  }
  function togli(...nomi: string[]) {
    const q = new URLSearchParams(query)
    for (const nome of nomi) q.delete(nome)
    cambia(q)
  }
  return { query, imposta, togli, azzera: () => cambia(new URLSearchParams()) }
}

/** Ricerca e filtri di manga e light novel. */
export function useRicerca() {
  const { query, ...resto } = useIndirizzo()
  const filtri: Filtri = {
    cerca: query.get('cerca') || '',
    stato: scelta(STATI, query.get('stato'), 'tutte'),
    altri: (Object.keys(ALTRI_FILTRI) as Filtri['altri']).filter((k) => query.has(k)),
    genere: traQueste(GENERI, query.get('genere')),
    target: traQueste(TARGET, query.get('target')),
  }
  return { filtri, ...resto }
}

/** Ricerca e filtri di Funko e LEGO. */
export function useRicercaOggetti() {
  const { query, ...resto } = useIndirizzo()
  return { cerca: query.get('cerca') || '', gruppo: query.get('gruppo') || '', ...resto }
}

/** L'ordine invece si ricorda anche alla riapertura. */
export const leggiOrdine = () => scelta(ORDINI, ordineSalvato.get(), 'titolo') as Ordine
export const leggiOrdineOggetti = () => scelta(ORDINI_OGGETTI, ordineOggettiSalvato.get(), 'nome') as OrdineOggetti
