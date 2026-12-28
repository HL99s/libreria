import { useState } from 'react'
import { createHashRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { Esci } from '../comuni/accesso'
import { Accesso } from '../funzioni/accesso/Accesso'
import { PaginaAcquisti } from '../funzioni/acquisti/PaginaAcquisti'
import { PaginaCollezione } from '../funzioni/collezione/PaginaCollezione'
import { PaginaCronologia } from '../funzioni/cronologia/PaginaCronologia'
import { PaginaImpostazioni } from '../funzioni/impostazioni/PaginaImpostazioni'
import { PaginaRiepilogo } from '../funzioni/riepilogo/PaginaRiepilogo'
import { PaginaSerie } from '../funzioni/serie/PaginaSerie'
import { collegato, soloQui } from '../servizi/dispositivo'
import { Struttura } from './Struttura'

// indirizzi dopo "#": GitHub Pages serve solo file, non conosce altri percorsi
const router = createHashRouter([
  {
    element: <Struttura />,
    children: [
      { index: true, element: <PaginaCollezione /> },
      { path: 'serie/:id', element: <PaginaSerie /> },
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
  if (!dentro) return <Accesso entra={() => setDentro(true)} />
  return (
    <Esci value={() => setDentro(false)}>
      <RouterProvider router={router} />
    </Esci>
  )
}
