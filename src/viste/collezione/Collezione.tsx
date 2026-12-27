import { useState } from 'react'
import { CartaSerie } from './CartaSerie'
import { Lista } from '../../componenti/Lista'
import { Strumenti } from './Strumenti'
import { ordineSalvato } from '../../servizi/dispositivo'
import { alterna, FILTRI, ordina, ORDINI, trovataPer, type Filtro, type Ordine } from '../../dominio/ricerca'
import { deposito, useDeposito } from '../../servizi/deposito'
import type { Voce } from '../../dominio/tipi'

// fuori dal componente: i filtri restano accesi cambiando vista
const accesi = deposito<Filtro[]>([])

interface Props {
  voci: Voce[]
  /** true se in libreria non c'è ancora niente */
  vuota: boolean
  parole: string[]
  aperta: string | null
  setAperta: (id: string | null) => void
  suModifica: (id: string) => void
  suVolume: (id: string, n: number | null) => void
}

export function Collezione({ voci, vuota, parole, aperta, setAperta, suModifica, suVolume }: Props) {
  const filtri = useDeposito(accesi)
  const [ordine, setOrdine] = useState<Ordine>(() => {
    const o = ordineSalvato.get()
    return o && Object.hasOwn(ORDINI, o) ? (o as Ordine) : 'titolo'
  })
  const l = ordina(
    voci.filter(([, s]) => filtri.every((f) => FILTRI[f].vale(s))),
    ordine,
  )
  const vuoto =
    parole.length || filtri.length
      ? 'Nessuna serie trovata' + (filtri.length ? ' con questi filtri.' : '.')
      : 'Nessuna serie. Aggiungi la prima con "+ Serie".'

  return (
    <>
      {!vuota && (
        <Strumenti
          quante={l.length}
          ordine={ordine}
          setOrdine={(o) => {
            setOrdine(o)
            ordineSalvato.set(o)
          }}
          filtri={filtri}
          suFiltro={(f) => {
            accesi.set(alterna(filtri, f))
            setAperta(null)
          }}
        />
      )}
      <Lista vuoto={!l.length && vuoto}>
        {l.map(([id, s]) => {
          // una sola serie trovata: si apre da sola
          const apri = aperta === id || (parole.length > 0 && l.length === 1 && aperta !== '')
          return (
            <CartaSerie
              key={id}
              serie={s}
              aperta={apri}
              trovataPer={trovataPer(s, parole)}
              suTocco={() => setAperta(apri ? '' : id)}
              suVolume={(n) => suVolume(id, n)}
              suModifica={() => suModifica(id)}
            />
          )
        })}
      </Lista>
    </>
  )
}
