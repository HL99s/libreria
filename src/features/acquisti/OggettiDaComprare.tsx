import { useRef } from 'react'
import { Button, Title } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { Link } from 'react-router'
import { useOggetti } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { chiudiMessaggio } from '../../shared/messaggio'
import { COLLEZIONI } from '../../domain/collezioni'
import type { TipoOggetto } from '../../domain/tipi'
import { useDeposito } from '../../services/deposito'
import { segnaOggettoComprato } from '../oggetti/azioni'
import stile from './PaginaAcquisti.module.css'
import { oggettiComprati } from './spunte'

/** Come i volumi, un pezzo comprato resta al suo posto finché non si passa a un'altra sezione. */
export function OggettiDaComprare({ tipo }: { tipo: TipoOggetto }) {
  const comprati = useDeposito(oggettiComprati)
  const ultimoTocco = useRef({ id: '', quando: 0 })
  const voci = useOggetti(tipo).filter(([id, o]) => o.cercato || comprati[id])

  function tocca(id: string, preso: boolean, quando: number) {
    // un doppio tocco vale uno, altrimenti il secondo annullerebbe il primo
    const doppio = ultimoTocco.current.id === id && quando - ultimoTocco.current.quando < 500
    ultimoTocco.current = { id, quando }
    if (doppio) return
    if (preso) {
      comprati[id]()
      chiudiMessaggio()
    } else oggettiComprati.set({ ...comprati, [id]: segnaOggettoComprato(id) })
  }

  return (
    <>
      {voci.length > 0 && (
        <section className={stile.sezione}>
          <Title order={2} size="h4" mb="xs">
            {COLLEZIONI[tipo].nome}
          </Title>
          <ul className={stile.elenco} aria-label={`${COLLEZIONI[tipo].nome} da comprare`}>
            {voci.map(([id, o]) => (
              <li key={id} className={stile.serie}>
                {/* ripete il titolo: si salta con la tastiera e nella lettura dello schermo */}
                <Link to={'/oggetto/' + id} className={stile.copertina} tabIndex={-1} aria-hidden="true">
                  <Copertina titolo={o.nome} file={o.cop} quadrata />
                </Link>
                <div>
                  <Link to={'/oggetto/' + id} className={stile.titolo}>
                    {o.nome}
                  </Link>
                  <p className={stile.nota}>
                    {[o.numero && 'N. ' + o.numero, o.gruppo, o.edizione].filter(Boolean).join(' · ')}
                  </p>
                  <Button
                    mt={8}
                    px="sm"
                    variant={o.cercato ? 'default' : 'filled'}
                    aria-label={`${o.cercato ? 'Segna come comprato' : 'Comprato, tocca per annullare'}: ${o.nome}`}
                    onClick={(e) => tocca(id, !o.cercato, e.timeStamp)}
                  >
                    {/* una sopra l'altra: il pulsante resta largo uguale */}
                    <span className={stile.scritte}>
                      <span data-nascosta={!o.cercato || undefined}>Segna come comprato</span>
                      <span data-nascosta={o.cercato || undefined}>Comprato</span>
                    </span>
                    {!o.cercato && <IconCheck size={13} stroke={3} className={stile.spunta} aria-hidden="true" />}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
