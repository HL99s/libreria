import { useState } from 'react'
import { Button, SegmentedControl, Title } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useNavigate } from 'react-router'
import { COLLEZIONI, diSerie, NOMI_COLLEZIONI, type Collezione } from '../../domain/collezioni'
import { PAROLE } from '../../domain/oggetti'
import { ElencoOggetti } from './ElencoOggetti'
import { ElencoSerie } from './ElencoSerie'
import stile from './PaginaCollezione.module.css'

/** Una delle quattro collezioni; in alto si passa dall'una all'altra. */
export function PaginaCollezione({ quale }: { quale: Collezione }) {
  const [nuovo, setNuovo] = useState(false)
  const vai = useNavigate()
  const finestra = { nuova: nuovo, chiudiNuova: () => setNuovo(false) }
  return (
    <>
      <header className={stile.testata}>
        <Title order={1}>Collezione</Title>
        <SegmentedControl
          fullWidth
          className={stile.scelta}
          aria-label="Quale collezione"
          data={NOMI_COLLEZIONI.map((value) => ({ value, label: COLLEZIONI[value].nome }))}
          value={quale}
          onChange={(c) => vai(COLLEZIONI[c].a)}
        />
        {/* la scritta è uguale per tutte: una più lunga andrebbe a capo sul telefono, spostando la pagina */}
        <Button
          className={stile.nuova}
          leftSection={<IconPlus size={18} aria-hidden="true" />}
          aria-label={diSerie(quale) ? 'Aggiungi serie' : PAROLE[quale].aggiungi}
          onClick={() => setNuovo(true)}
        >
          Aggiungi
        </Button>
      </header>
      {/* con la chiave ogni collezione riparte dalla sua ricerca */}
      {diSerie(quale) ? (
        <ElencoSerie key={quale} tipo={quale} {...finestra} />
      ) : (
        <ElencoOggetti key={quale} tipo={quale} {...finestra} />
      )}
    </>
  )
}
