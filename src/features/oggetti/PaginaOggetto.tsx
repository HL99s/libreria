import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Text, Title } from '@mantine/core'
import { Link, useParams } from 'react-router'
import { BarraPagina } from '../../shared/BarraPagina'
import { ultimaCollezione, useOggetto } from '../../shared/collezione'
import { Copertina } from '../../shared/Copertina'
import { useTorna } from '../../shared/indietro'
import { Ingrandibile } from '../../shared/Ingrandibile'
import { COLLEZIONI } from '../../domain/collezioni'
import { PAROLE } from '../../domain/oggetti'
import { dataEstesa } from '../../domain/testi'
import { useDeposito } from '../../services/deposito'
import { eliminaConAvviso, segnaOggettoComprato } from './azioni'
import { ModuloOggetto } from './ModuloOggetto'
import stile from './PaginaOggetto.module.css'

/** Un Funko Pop o un set LEGO, da guardare. Si cambia da "Modifica". */
export function PaginaOggetto() {
  const { id = '' } = useParams()
  const o = useOggetto(id)
  const collezione = useDeposito(ultimaCollezione)
  const [modifica, setModifica] = useState(false)
  const torna = useTorna(o ? COLLEZIONI[o.tipo].a : '/')

  if (!o)
    return (
      <>
        <Title order={1}>Funko o LEGO non trovato</Title>
        <Button component={Link} to={collezione} mt="md">
          Vai alla collezione
        </Button>
      </>
    )

  const dati: [string, string | undefined][] = [
    ['Numero', o.numero],
    [PAROLE[o.tipo].gruppo, o.gruppo],
    // nei Funko senza edizione è solo una scritta: nei dati resta vuota
    ['Edizione', o.edizione || (o.tipo === 'funko' ? 'Regular' : undefined)],
    ['Pezzi', o.pezzi?.toLocaleString('it-IT')],
    ['Nella collezione dal', o.aggiunta && !o.cercato ? dataEstesa(o.aggiunta) : undefined],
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
        </div>
      </div>
      {modifica && (
        <ModuloOggetto
          id={id}
          tipo={o.tipo}
          chiudi={() => setModifica(false)}
          suElimina={() => {
            // la finestra va chiusa prima: finché è aperta "Indietro" chiuderebbe solo quella
            flushSync(() => setModifica(false))
            torna()
            eliminaConAvviso(id)
          }}
        />
      )}
    </>
  )
}
