import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Text, Title } from '@mantine/core'
import { Link, useParams } from 'react-router'
import { ultimaCollezione, useSerie } from '../../shared/collezione'
import { BarraPagina } from '../../shared/BarraPagina'
import { Copertina } from '../../shared/Copertina'
import { useTorna } from '../../shared/indietro'
import { Ingrandibile } from '../../shared/Ingrandibile'
import { COLLEZIONI } from '../../domain/collezioni'
import { conGiorno } from '../../domain/testi'
import { senzaTipo, tipoDi } from '../../domain/tipoSerie'
import { useDeposito } from '../../services/deposito'
import { AggiungiVolume } from './AggiungiVolume'
import { eliminaSerie } from './azioni'
import { GrigliaVolumi } from './GrigliaVolumi'
import { ModificaEtichetta } from './ModificaEtichetta'
import { ModuloSerie } from './ModuloSerie'
import stile from './PaginaSerie.module.css'
import { SchedaVolume } from './SchedaVolume'
import { Sezione } from './Sezione'
import { StatoSerie } from './StatoSerie'

export function PaginaSerie() {
  const { id = '' } = useParams()
  const s = useSerie(id)
  const collezione = useDeposito(ultimaCollezione)
  const [modifica, setModifica] = useState(false)
  const [volume, setVolume] = useState<number | null>(null)
  /** Finestra per aggiungere: `true` = un volume da scegliere o un extra, un numero = un'altra edizione di quel volume. */
  const [nuovo, setNuovo] = useState<number | boolean>(false)
  /** Edizione speciale o extra (`n` = '') da cambiare. */
  const [etichetta, setEtichetta] = useState<{ n: number | ''; nome: string } | null>(null)
  const indietro = useTorna(s ? COLLEZIONI[tipoDi(s)].a : '/')

  if (!s)
    return (
      <>
        <Title order={1}>Serie non trovata</Title>
        <Button component={Link} to={collezione} mt="md">
          Vai alla collezione
        </Button>
      </>
    )

  return (
    <>
      <BarraPagina torna={indietro} modifica={() => setModifica(true)} larghezza={976} />
      <div className={stile.pagina}>
        <div className={stile.copertina}>
          <Ingrandibile titolo={senzaTipo(s.titolo)} file={s.cop}>
            <Copertina titolo={s.titolo} file={s.cop} />
          </Ingrandibile>
        </div>
        <header className={stile.testata}>
          <Title order={1} className={stile.titolo}>
            {senzaTipo(s.titolo)}
          </Title>
          <Text c="var(--tenue)">{[COLLEZIONI[tipoDi(s)].nome, s.target, s.editore].filter(Boolean).join(' · ')}</Text>
          {!!s.generi?.length && <Text c="var(--tenue)">{s.generi.join(', ')}</Text>}
        </header>
        <div className={stile.sezioni}>
          <GrigliaVolumi
            id={id}
            serie={s}
            apri={setVolume}
            aggiungi={() => setNuovo(true)}
            modifica={(n, nome) => setEtichetta({ n, nome })}
          />
          <Sezione titolo="Stato della serie">
            <StatoSerie id={id} serie={s} />
            {s.aggiunta && (
              <Text size="sm" c="var(--tenue)" ta="right" mt="lg">
                Nella collezione {conGiorno('dal', s.aggiunta)}
              </Text>
            )}
          </Sezione>
        </div>
      </div>
      {volume !== null && (
        <SchedaVolume
          id={id}
          serie={s}
          n={volume}
          chiudi={() => setVolume(null)}
          aggiungi={() => {
            setVolume(null)
            setNuovo(volume)
          }}
          modifica={(nome) => {
            setVolume(null)
            setEtichetta({ n: volume, nome })
          }}
        />
      )}
      {nuovo && (
        <AggiungiVolume id={id} serie={s} volume={nuovo === true ? undefined : nuovo} chiudi={() => setNuovo(false)} />
      )}
      {etichetta && <ModificaEtichetta id={id} serie={s} {...etichetta} chiudi={() => setEtichetta(null)} />}
      {modifica && (
        <ModuloSerie
          id={id}
          chiudi={() => setModifica(false)}
          suElimina={() => {
            // la finestra va chiusa prima: finché è aperta "Indietro" chiuderebbe solo quella
            flushSync(() => setModifica(false))
            indietro()
            eliminaSerie(id)
          }}
        />
      )}
    </>
  )
}
