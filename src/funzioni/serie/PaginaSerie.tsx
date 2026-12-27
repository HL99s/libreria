import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Text, Title } from '@mantine/core'
import { IconArrowLeft, IconPencil } from '@tabler/icons-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useSerie } from '../../comuni/collezione'
import { Copertina } from '../../comuni/Copertina'
import { completa, etichette, mancanti, possedute, ultimo } from '../../dominio/serie'
import { alNumero, dataEstesa } from '../../dominio/testi'
import { senzaTipo, tipoDi } from '../../dominio/tipo'
import type { Serie } from '../../dominio/tipi'
import { AggiungiVolume } from './AggiungiVolume'
import { eliminaSerie } from './azioni'
import { GrigliaVolumi } from './GrigliaVolumi'
import { ModuloSerie } from './ModuloSerie'
import stile from './PaginaSerie.module.css'
import { SchedaVolume } from './SchedaVolume'
import { StatoSerie } from './StatoSerie'

function situazione(s: Serie) {
  const n = possedute(s).length
  if (!n) return 'Non hai ancora nessun volume.'
  // una serie segnata completa può avere volumi saltati: allora "tutti" non sarebbe vero
  if (completa(s) && !mancanti(s).length) return n === 1 ? 'Hai il volume unico.' : `Hai tutti e ${n} i volumi.`
  const u = ultimo(s)
  if (n === 1) return u === 1 ? 'Hai 1 volume.' : `Hai solo il volume ${u}.`
  return u === n ? `Hai ${n} volumi.` : `Hai ${n} volumi, fino ${alNumero(u)}.`
}

export function PaginaSerie() {
  const { id = '' } = useParams()
  const s = useSerie(id)
  const [modifica, setModifica] = useState(false)
  const [volume, setVolume] = useState<number | null>(null)
  /** Finestra per aggiungere: `true` = un volume da scegliere, un numero = un'altra edizione di quel volume. */
  const [nuovo, setNuovo] = useState<number | boolean>(false)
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

  const extra = etichette(s.ed, '')
  // con un indirizzo aperto direttamente non c'è una pagina precedente a cui tornare
  const indietro = () => (key === 'default' ? vai('/') : vai(-1))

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
          <Text c="var(--tenue)">
            {[tipoDi(s) === 'novel' ? 'Novel' : 'Manga', s.editore].filter(Boolean).join(' · ')}
          </Text>
          <Text fw={600}>{situazione(s)}</Text>
          <Button
            variant="default"
            leftSection={<IconPencil size={18} aria-hidden="true" />}
            onClick={() => setModifica(true)}
          >
            Modifica
          </Button>
        </header>
        <section className={stile.volumi} aria-label="Volumi">
          <GrigliaVolumi id={id} serie={s} apri={setVolume} aggiungi={() => setNuovo(true)} />
          <StatoSerie id={id} serie={s} />
          <dl className={stile.dati}>
            {extra.length > 0 && (
              <>
                <dt>Extra</dt>
                <dd>{extra.join(', ')}</dd>
              </>
            )}
            {s.aggiunta && (
              <>
                <dt>In libreria dal</dt>
                <dd>{dataEstesa(s.aggiunta)}</dd>
              </>
            )}
          </dl>
        </section>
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
        />
      )}
      {nuovo && (
        <AggiungiVolume id={id} serie={s} volume={nuovo === true ? undefined : nuovo} chiudi={() => setNuovo(false)} />
      )}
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
