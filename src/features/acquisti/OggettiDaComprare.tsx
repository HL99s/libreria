import { useOggetti } from '../../shared/collezione'
import { chiudiMessaggio } from '../../shared/messaggio'
import type { TipoOggetto } from '../../domain/tipi'
import { useDeposito } from '../../services/deposito'
import { segnaOggettoComprato } from '../oggetti/azioni'
import stile from './PaginaAcquisti.module.css'
import { Elenco, PulsanteComprato, Riga } from './Riga'
import { oggettiComprati } from './spunte'

/** Come i volumi, un pezzo comprato resta al suo posto finché non si passa a un'altra sezione. */
export function OggettiDaComprare({ tipo }: { tipo: TipoOggetto }) {
  const comprati = useDeposito(oggettiComprati)
  const voci = useOggetti(tipo).filter(([id, o]) => o.cercato || comprati[id])

  function tocca(id: string, preso: boolean) {
    if (preso) {
      comprati[id]()
      chiudiMessaggio()
    } else oggettiComprati.set({ ...comprati, [id]: segnaOggettoComprato(id) })
  }

  if (!voci.length) return null
  return (
    <Elenco collezione={tipo}>
      {voci.map(([id, o]) => (
        <Riga
          key={id}
          a={'/oggetto/' + id}
          titolo={o.nome}
          file={o.cop}
          quadrata
          nota={[o.numero && 'N. ' + o.numero, o.gruppo, o.edizione].filter(Boolean).join(' · ')}
        >
          <PulsanteComprato mt={8} preso={!o.cercato} cosa={o.nome} tocca={() => tocca(id, !o.cercato)}>
            {/* una sopra l'altra: il pulsante resta largo uguale */}
            <span className={stile.scritte}>
              <span data-nascosta={!o.cercato || undefined}>Segna come comprato</span>
              <span data-nascosta={o.cercato || undefined}>Comprato</span>
            </span>
          </PulsanteComprato>
        </Riga>
      ))}
    </Elenco>
  )
}
