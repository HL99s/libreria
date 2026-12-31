import { UnstyledButton } from '@mantine/core'
import { esciDallaDemo, inDemo } from './barriera'
import stile from './BarraDemo.module.css'

export function BarraDemo() {
  if (!inDemo) return null
  return (
    <div className={stile.barra} role="region" aria-label="Demo">
      <span>Demo: dati inventati</span>
      <UnstyledButton className={stile.esci} onClick={esciDallaDemo}>
        Esci
      </UnstyledButton>
    </div>
  )
}
