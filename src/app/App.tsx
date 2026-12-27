import { useState } from 'react'
import { collegato, soloQui } from '../servizi/dispositivo'
import { Accesso } from '../viste/Accesso'
import { Libreria } from './Libreria'

export function App() {
  const [dentro, setDentro] = useState(() => collegato() || soloQui.get())
  return dentro ? <Libreria esci={() => setDentro(false)} /> : <Accesso entra={() => setDentro(true)} />
}
