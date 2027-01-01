import { useState } from 'react'
import { Button, Group, Text, Title } from '@mantine/core'
import { Link, useParams } from 'react-router'
import { ultimaCollezione, useSerie } from '../../shared/collezione'
import { BarraPagina } from '../../shared/BarraPagina'
import { Copertina } from '../../shared/Copertina'
import { Elimina } from '../../shared/Elimina'
import { useTorna } from '../../shared/indietro'
import { Ingrandibile } from '../../shared/Ingrandibile'
import { COLLEZIONI } from '../../domain/collezioni'
import { copie, etichette } from '../../domain/serie'
import { alNumero, conGiorno } from '../../domain/testi'
import type { Serie } from '../../domain/tipi'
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

/** Cosa si perde eliminandola: " e i 9 volumi che contiene", ma "gli 8" e "gli 11". */
function contenuto(s: Serie) {
  const volumi = copie(s)
  const extra = etichette(s.ed, '').length
  if (volumi === 1) return ' e il volume che contiene'
  if (volumi) return ` e ${alNumero(volumi).startsWith("all'") ? 'gli' : 'i'} ${volumi} volumi che contiene`
  // un cofanetto non conta come volume
  return extra ? ` e ${extra === 1 ? "l'extra" : 'gli extra'} che contiene` : ''
}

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
            <Group justify="space-between" gap="xs" mt="lg">
              <Elimina
                nome="Elimina serie"
                domanda="Eliminare la serie?"
                elimina={() => {
                  indietro()
                  eliminaSerie(id)
                }}
              >
                Elimini {senzaTipo(s.titolo)}
                {contenuto(s)}.
              </Elimina>
              {s.aggiunta && (
                <Text size="sm" c="var(--tenue)">
                  Nella collezione {conGiorno('dal', s.aggiunta)}
                </Text>
              )}
            </Group>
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
      {modifica && <ModuloSerie id={id} chiudi={() => setModifica(false)} />}
    </>
  )
}
