import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Text, Title } from '@mantine/core'
import { IconArrowLeft, IconPencil } from '@tabler/icons-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSerie } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { COLLEZIONI } from '../../dominio/collezioni'
import { dataEstesa } from '../../dominio/testi'
import { senzaTipo, tipoDi } from '../../dominio/tipo'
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
  const [modifica, setModifica] = useState(false)
  const [volume, setVolume] = useState<number | null>(null)
  /** Finestra per aggiungere: `true` = un volume da scegliere o un extra, un numero = un'altra edizione di quel volume. */
  const [nuovo, setNuovo] = useState<number | boolean>(false)
  /** Edizione speciale o extra (`n` = '') da cambiare. */
  const [etichetta, setEtichetta] = useState<{ n: number | ''; nome: string } | null>(null)
  const vai = useNavigate()
  const { key } = useLocation()

  if (!s)
    return (
      <>
        <Title order={1}>Serie non trovata</Title>
        <Button component={Link} to="/" mt="md">
          Vai alla collezione
        </Button>
      </>
    )

  // con un indirizzo aperto direttamente non c'è una pagina precedente a cui tornare
  const indietro = () => (key === 'default' ? vai(COLLEZIONI[tipoDi(s)].a) : vai(-1))

  return (
    <>
      <Button
        variant="subtle"
        color="gray"
        ml={-12}
        mb="xs"
        c="var(--inchiostro)"
        leftSection={<IconArrowLeft size={18} aria-hidden="true" />}
        onClick={indietro}
      >
        Indietro
      </Button>
      <div className={stile.pagina}>
        <div className={stile.copertina}>
          <Copertina titolo={s.titolo} file={s.cop} />
        </div>
        <header className={stile.testata}>
          <Title order={1} className={stile.titolo}>
            {senzaTipo(s.titolo)}
          </Title>
          <Text c="var(--tenue)">{[COLLEZIONI[tipoDi(s)].nome, s.editore].filter(Boolean).join(' · ')}</Text>
          <Button
            variant="default"
            leftSection={<IconPencil size={18} aria-hidden="true" />}
            onClick={() => setModifica(true)}
          >
            Modifica
          </Button>
        </header>
        <div className={stile.sezioni}>
          <GrigliaVolumi
            id={id}
            serie={s}
            apri={setVolume}
            aggiungi={() => setNuovo(true)}
            modificaExtra={(nome) => setEtichetta({ n: '', nome })}
          />
          <Sezione titolo="Stato della serie">
            <StatoSerie id={id} serie={s} />
            {s.aggiunta && (
              <Text size="sm" c="var(--tenue)" ta="right" mt="lg">
                In libreria dal {dataEstesa(s.aggiunta)}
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
