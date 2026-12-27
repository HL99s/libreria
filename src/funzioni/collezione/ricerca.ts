import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ALTRI_FILTRI, ORDINI, STATI, TIPI, type Filtri, type Ordine } from '../../dominio/ricerca'
import { deposito } from '../../servizi/deposito'
import { ordineSalvato } from '../../servizi/dispositivo'

const scelta = <T extends object>(voci: T, k: string | null, base: keyof T) =>
  k && Object.hasOwn(voci, k) ? (k as keyof T) : base

/** Ricerca e filtri come stanno nell'indirizzo: restano passando a un'altra pagina e tornando. */
export const ultimaRicerca = deposito('')

export function useRicerca() {
  const [indirizzo, setIndirizzo] = useSearchParams()
  // l'indirizzo cambia con un attimo di ritardo: se i campi dipendessero da lui, scrivendo in fretta si perderebbero lettere
  const [query, setQuery] = useState(indirizzo)
  const testo = query.toString()
  useEffect(() => ultimaRicerca.set(testo && '?' + testo), [testo])

  const filtri: Filtri = {
    cerca: query.get('cerca') || '',
    stato: scelta(STATI, query.get('stato'), 'tutte'),
    tipo: scelta(TIPI, query.get('tipo'), 'tutti'),
    altri: (Object.keys(ALTRI_FILTRI) as Filtri['altri']).filter((k) => query.has(k)),
  }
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
  const azzera = () => cambia(new URLSearchParams())
  return { filtri, imposta, azzera }
}

/** L'ordine invece si ricorda anche alla riapertura. */
export const leggiOrdine = () => scelta(ORDINI, ordineSalvato.get(), 'titolo') as Ordine
