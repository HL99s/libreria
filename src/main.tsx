import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { seguiVersioni } from './dati/aggiornamento'
import { seguiAltreSchede } from './dati/archivio'
import './tema.css'
import './base.css'

seguiAltreSchede()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD) seguiVersioni()
