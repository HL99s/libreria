import { createContext, useContext } from 'react'

/** Torna alla pagina in cui si inserisce la chiave. */
export const Esci = createContext<() => void>(() => {})
export const useEsci = () => useContext(Esci)
