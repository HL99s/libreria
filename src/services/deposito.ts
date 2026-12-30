import { useSyncExternalStore } from 'react'

/** Un valore condiviso fuori da React, che ridisegna i componenti che lo usano. */
export function deposito<T>(valore: T) {
  const ascoltatori = new Set<() => void>()
  return {
    get: () => valore,
    set(nuovo: T) {
      if (Object.is(nuovo, valore)) return
      valore = nuovo
      for (const f of ascoltatori) f()
    },
    ascolta(f: () => void) {
      ascoltatori.add(f)
      return () => void ascoltatori.delete(f)
    },
  }
}
export type Deposito<T> = ReturnType<typeof deposito<T>>
/** Il valore attuale; il componente si ridisegna quando cambia. */
export const useDeposito = <T>(d: Deposito<T>) => useSyncExternalStore(d.ascolta, d.get)
