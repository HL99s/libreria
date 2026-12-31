// per primo: nella demo sostituisce memoria e rete prima che un altro modulo le usi
import '../demo/barriera'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import 'virtual:tema-mantine.css'
import './tema.css'
import { seguiVersioni } from '../services/aggiornamento'
import { seguiAltreSchede } from '../services/archivio'
import { App } from './App'
import { ColoreBarra } from './ColoreBarra'
import { tema } from './tema'
import { bloccaZoom } from './zoom'

seguiAltreSchede()
bloccaZoom()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* variabili e classi verrebbero inserite con un <style>, che la CSP blocca: le variabili le scrive vite.tema.ts */}
    <MantineProvider theme={tema} defaultColorScheme="auto" withCssVariables={false} withGlobalClasses={false}>
      <ColoreBarra />
      <App />
    </MantineProvider>
  </StrictMode>,
)

if (import.meta.env.PROD) seguiVersioni()
