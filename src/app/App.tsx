import { useState } from 'react'
import { createHashRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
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
])

export function App() {
  const [dentro, setDentro] = useState(() => collegato() || soloQui.get())
  function entra() {
    // alla schermata iniziale si torna dalle Impostazioni: entrando si vuole la collezione
    if (router.state.location.pathname === '/impostazioni') void router.navigate('/', { replace: true })
    setDentro(true)
  }
  return (
    <>
      {dentro ? <RouterProvider router={router} /> : <Accesso entra={entra} />}
      <BarraDemo />
    </>
  )
}
