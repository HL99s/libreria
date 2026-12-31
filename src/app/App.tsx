import { useState } from 'react'
import { createHashRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { useTorna } from '../shared/indietro'
import { COLLEZIONI, NOMI_COLLEZIONI } from '../domain/collezioni'
import { Accesso } from '../features/accesso/Accesso'
import { PaginaAcquisti } from '../features/acquisti/PaginaAcquisti'
import { PaginaCollezione } from '../features/collezione/PaginaCollezione'
import { PaginaCronologia } from '../features/cronologia/PaginaCronologia'
import { PaginaImpostazioni } from '../features/impostazioni/PaginaImpostazioni'
import { PaginaOggetto } from '../features/oggetti/PaginaOggetto'
import { PaginaRiepilogo } from '../features/riepilogo/PaginaRiepilogo'
import { PaginaSerie } from '../features/serie/PaginaSerie'
import { BarraDemo } from '../demo/BarraDemo'
import { collegato, soloQui } from '../services/dispositivo'
import { Struttura } from './Struttura'

/** Aperta dalle Impostazioni: è una pagina come le altre, così "Indietro" funziona. */
function CambiaChiave() {
  const torna = useTorna('/impostazioni')
  return <Accesso entra={torna} annulla={torna} />
}

// indirizzi dopo "#": GitHub Pages serve solo file, non conosce altri percorsi
const router = createHashRouter([
  {
    element: <Struttura />,
    children: [
      ...NOMI_COLLEZIONI.map((c) => ({ path: COLLEZIONI[c].a, element: <PaginaCollezione quale={c} /> })),
      { path: 'serie/:id', element: <PaginaSerie /> },
      { path: 'oggetto/:id', element: <PaginaOggetto /> },
      { path: 'comprare', element: <PaginaAcquisti /> },
      { path: 'riepilogo', element: <PaginaRiepilogo /> },
      { path: 'cronologia', element: <PaginaCronologia /> },
      { path: 'impostazioni', element: <PaginaImpostazioni /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
  // fuori dalla struttura: tornando si sincronizza con la chiave nuova
  { path: 'chiave', element: <CambiaChiave /> },
])

export function App() {
  const [dentro, setDentro] = useState(() => collegato() || soloQui.get())
  function entra() {
    // scollegato da un'altra scheda mentre era aperta: la chiave verrebbe chiesta due volte
    if (router.state.location.pathname === '/chiave') void router.navigate('/', { replace: true })
    setDentro(true)
  }
  return (
    <>
      {dentro ? <RouterProvider router={router} /> : <Accesso entra={entra} />}
      <BarraDemo />
    </>
  )
}
