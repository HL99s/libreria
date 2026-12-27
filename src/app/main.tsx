import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { seguiVersioni } from '../servizi/aggiornamento'
import { seguiAltreSchede } from '../servizi/archivio'
import './tema.css'
import './base.css'

seguiAltreSchede()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD) seguiVersioni()
