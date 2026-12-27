// Prototipo della nuova interfaccia. Dati inventati, solo in memoria: non importa mai archivio, sincronizzazione o GitHub.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import { createHashRouter, Navigate } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import '@fontsource-variable/archivo/wght.css'
import '@mantine/core/styles.css'
import 'virtual:tema-mantine.css'
import './tema.css'
import { PaginaCollezione } from './collezione/PaginaCollezione'
import { PaginaSerie } from './serie/PaginaSerie'
import { InArrivo } from './struttura/InArrivo'
import { Struttura } from './struttura/Struttura'
import { tema } from './tema'

// indirizzi dopo "#": GitHub Pages serve solo file, non conosce altri percorsi
const router = createHashRouter([
  {
    element: <Struttura />,
    children: [
      { index: true, element: <PaginaCollezione /> },
      { path: 'serie/:id', element: <PaginaSerie /> },
      { path: 'comprare', element: <InArrivo titolo="Da comprare" /> },
      { path: 'riepilogo', element: <InArrivo titolo="Riepilogo" /> },
      { path: 'impostazioni', element: <InArrivo titolo="Impostazioni" /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={tema} defaultColorScheme="auto" withCssVariables={false} withGlobalClasses={false}>
      <RouterProvider router={router} />
    </MantineProvider>
  </StrictMode>,
)
