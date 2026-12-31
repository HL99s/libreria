import type { ReactNode } from 'react'
import { Text, Title } from '@mantine/core'
import stile from './Voce.module.css'

/** Un argomento con la sua spiegazione e i suoi pulsanti: nelle Impostazioni e nella schermata di accesso. */
export function Voce({ titolo, testo, children }: { titolo: string; testo?: string; children: ReactNode }) {
  return (
    <section className={stile.voce}>
      <Title order={2} size="h4">
        {titolo}
      </Title>
      {testo && <Text c="var(--tenue)">{testo}</Text>}
      {children}
    </section>
  )
}
