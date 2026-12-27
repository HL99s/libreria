import { useState } from 'react'
import { Button, Switch, Text, Title } from '@mantine/core'
import { IconArrowLeft, IconPencil } from '@tabler/icons-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { completa, elimina, etichette, mancanti, possedute, salvaSerie, campiDi, usciti } from '../../dominio/serie'
import { dataEstesa, inTesto } from '../../dominio/testi'
import type { Serie } from '../../dominio/tipi'
import { Copertina } from '../comuni/Copertina'
import { senzaTipo, tipoDi } from '../comuni/tipo'
import { cambia, useDati } from '../dati'
import { GrigliaVolumi } from './GrigliaVolumi'
import { ModuloSerie } from './ModuloSerie'
import stile from './PaginaSerie.module.css'
import { SchedaVolume } from './SchedaVolume'

function situazione(s: Serie) {
  const n = possedute(s).length
  const m = mancanti(s)
  if (!n) return 'Non hai ancora nessun volume.'
  if (completa(s)) return n === 1 ? 'Hai il volume unico.' : `Hai tutti i ${n} volumi.`
  if (!m.length)
    return s.usciti ? `Sei in pari: hai tutti i ${n} usciti.` : n === 1 ? 'Hai 1 volume.' : `Hai ${n} volumi.`
  return `Hai ${n} volumi su ${usciti(s)}. ${m.length === 1 ? 'Manca il' : 'Mancano'} ${inTesto(m)}.`
}

export function PaginaSerie() {
  const { id = '' } = useParams()
  const s = useDati().serie[id]
  const [modifica, setModifica] = useState(false)
  // un numero = volume aperto, 'altro' = da scegliere
  const [volume, setVolume] = useState<number | 'altro' | null>(null)
  const vai = useNavigate()
  const { key } = useLocation()

  if (!s || s.eliminata)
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
        Collezione
      </Button>
      <div className={stile.pagina}>
        <div className={stile.copertina}>
          <Copertina titolo={s.titolo} />
        </div>
        <header className={stile.testata}>
          <Title order={1} className={stile.titolo}>
            {senzaTipo(s.titolo)}
          </Title>
          <Text c="var(--tenue)">
            {[tipoDi(s) === 'novel' ? 'Novel' : 'Manga', s.editore, s.conclusa ? 'conclusa' : 'in corso']
              .filter(Boolean)
              .join(' · ')}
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
          <GrigliaVolumi id={id} serie={s} apri={setVolume} />
          <Switch
            mt="lg"
            label="Sto completando questa serie"
            description='I volumi che mancano vanno da soli in "Da comprare".'
            checked={!!s.segui}
            onChange={(e) => {
              const segui = e.currentTarget.checked
              cambia(id, (x) => salvaSerie(x, { ...campiDi(x), segui }))
            }}
          />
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
            {s.prossima && (
              <>
                <dt>Prossimo volume</dt>
                <dd>{dataEstesa(s.prossima)}</dd>
              </>
            )}
          </dl>
        </section>
      </div>
      {volume !== null && (
        <SchedaVolume id={id} serie={s} iniziale={volume === 'altro' ? null : volume} chiudi={() => setVolume(null)} />
      )}
      {modifica && (
        <ModuloSerie
          id={id}
          chiudi={() => setModifica(false)}
          suElimina={() => {
            vai('/', { replace: true })
            cambia(id, (x) => elimina(x, true), `${senzaTipo(s.titolo)} eliminata`)
          }}
        />
      )}
    </>
  )
}
