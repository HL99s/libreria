import type { ReactNode } from 'react'
import { Text, Title } from '@mantine/core'
import stile from './Voce.module.css'

interface Props {
  titolo: string
  testo?: string
  /** Altro testo, sotto la spiegazione. */
  nota?: ReactNode
  /** Sul PC i comandi stanno a destra del testo. */
  affiancata?: boolean
  children: ReactNode
}

/** Un argomento con la sua spiegazione e i suoi pulsanti: nelle Impostazioni e nella schermata di accesso. */
export function Voce({ titolo, testo, nota, affiancata, children }: Props) {
  const parole = (
    <>
      <Title order={2} size="h4">
        {titolo}
      </Title>
      {testo && <Text c="var(--tenue)">{testo}</Text>}
      {nota}
    </>
  )
  if (!affiancata)
    return (
      <section className={stile.voce}>
        {parole}
        {children}
      </section>
    )
  return (
    <section className={`${stile.voce} ${stile.affiancata}`}>
      <div>{parole}</div>
      <div>{children}</div>
    </section>
  )
}
