import { useRef, useState } from 'react'
import { Button, Title } from '@mantine/core'
import { IconCheck } from '@tabler/icons-react'
import { useOggetti } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { chiudiMessaggio } from '../../comuni/messaggio'
import { COLLEZIONI } from '../../dominio/collezioni'
import type { TipoOggetto } from '../../dominio/tipi'
import { segnaOggettoComprato } from '../oggetti/azioni'
import { ModuloOggetto } from '../oggetti/ModuloOggetto'
import stile from './PaginaAcquisti.module.css'

/** Come i volumi, un pezzo comprato resta al suo posto finché non si lascia la pagina. */
export function OggettiDaComprare({ tipo }: { tipo: TipoOggetto }) {
  const [comprati, setComprati] = useState<Record<string, () => void>>({})
  const [aperto, setAperto] = useState<string | null>(null)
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
    } else setComprati({ ...comprati, [id]: segnaOggettoComprato(id) })
  }

  return (
    <>
      {voci.length > 0 && (
        <section className={stile.oggetti}>
          <Title order={2} size="h4" mb="xs">
            {COLLEZIONI[tipo].nome}
          </Title>
          <ul className={stile.elenco} aria-label={`${COLLEZIONI[tipo].nome} da comprare`}>
            {voci.map(([id, o]) => (
              <li key={id} className={stile.serie}>
                <div className={stile.copertina}>
                  <Copertina titolo={o.nome} file={o.cop} quadrata />
                </div>
                <div>
                  <button type="button" className={`${stile.titolo} ${stile.apri}`} onClick={() => setAperto(id)}>
                    {o.nome}
                  </button>
                  <p className={stile.nota}>
                    {[o.numero && 'n. ' + o.numero, o.gruppo, o.variante].filter(Boolean).join(' · ')}
                  </p>
                  <Button
                    mt={8}
                    variant={o.cercato ? 'default' : 'filled'}
                    aria-label={`${o.cercato ? 'Segna come comprato' : 'Comprato, tocca per annullare'}: ${o.nome}`}
                    onClick={(e) => tocca(id, !o.cercato, e.timeStamp)}
                  >
                    Comprato
                    {!o.cercato && <IconCheck size={13} stroke={3} className={stile.spunta} aria-hidden="true" />}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {aperto && <ModuloOggetto id={aperto} tipo={tipo} chiudi={() => setAperto(null)} />}
    </>
  )
}
