import { useState } from 'react'
import { Button, Text, Title } from '@mantine/core'
import { useParams } from 'react-router'
import { BarraPagina } from '../../shared/BarraPagina'
import { useOggetto } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { Elimina } from '../../shared/Elimina'
import { useTorna } from '../../shared/indietro'
import { Ingrandibile } from '../../shared/Ingrandibile'
import { NonTrovata } from '../../shared/NonTrovata'
import { COLLEZIONI } from '../../domain/collezioni'
import { PAROLE } from '../../domain/oggetti'
import { REGULAR } from '../../domain/tipi'
import { dataEstesa, numero } from '../../domain/testi'
import { eliminaConAvviso, segnaOggettoComprato } from './azioni'
import { ModuloOggetto } from './ModuloOggetto'
import stile from './PaginaOggetto.module.css'

/** Un Funko Pop o un set LEGO, da guardare. Si cambia da "Modifica". */
export function PaginaOggetto() {
  const { id = '' } = useParams()
  const o = useOggetto(id)
  const [modifica, setModifica] = useState(false)
  const torna = useTorna(o ? COLLEZIONI[o.tipo].a : '/')

  if (!o) return <NonTrovata titolo="Funko o LEGO non trovato" />

  const dati: [string, string | undefined][] = [
    ['Numero', o.numero],
    [PAROLE[o.tipo].gruppo, o.gruppo],
    // nei Funko senza edizione è solo una scritta: nei dati resta vuota
    ['Edizione', o.edizione || (o.tipo === 'funko' ? REGULAR : undefined)],
    ['Pezzi', o.pezzi ? numero(o.pezzi) : undefined],
    ['Data di aggiunta', o.aggiunta && !o.cercato ? dataEstesa(o.aggiunta) : undefined],
    ['Note', o.note],
  ]
  const presenti = dati.filter(([, valore]) => valore)

  return (
    <>
      <BarraPagina torna={torna} modifica={() => setModifica(true)} larghezza={980} />
      <div className={stile.pagina}>
        <div className={stile.foto}>
          <Ingrandibile titolo={o.nome} file={o.cop}>
            <Copertina titolo={o.nome} file={o.cop} quadrata />
          </Ingrandibile>
        </div>
        <div>
          <header className={stile.testata}>
            <Title order={1} className={stile.titolo}>
              {o.nome}
            </Title>
            <Text c="var(--tenue)">
              {COLLEZIONI[o.tipo].nome}
              {o.cercato && <span className={stile.cercato}> · Da comprare</span>}
            </Text>
            {o.cercato && (
              <Button mt="xs" onClick={() => segnaOggettoComprato(id)}>
                Segna come comprato
              </Button>
            )}
          </header>
          {presenti.length > 0 && (
            <dl className={stile.dati}>
              {presenti.map(([nome, valore]) => (
                <div key={nome}>
                  <dt>{nome}</dt>
                  <dd>{valore}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className={stile.elimina}>
            <Elimina
              nome={PAROLE[o.tipo].elimina}
              domanda={PAROLE[o.tipo].eliminare}
              elimina={() => {
                torna()
                eliminaConAvviso(id)
              }}
            >
              Elimini {o.nome} {o.cercato ? 'da quelli da comprare' : 'dalla collezione'}.
            </Elimina>
          </div>
        </div>
      </div>
      {modifica && <ModuloOggetto id={id} tipo={o.tipo} chiudi={() => setModifica(false)} />}
    </>
  )
}
