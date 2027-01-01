import { useId, type ReactNode } from 'react'
import { Text, Title } from '@mantine/core'
import stile from './Sezione.module.css'

interface Props {
  titolo: string
  /** Continua il titolo, con meno risalto. */
  precisazione?: string
  /** Spiegazione sotto il titolo; anche vuota occupa la sua riga, così ciò che segue non si sposta quando cambia. */
  nota?: string
  /** Pulsante accanto al titolo, per ciò che riguarda solo questa sezione. */
  azione?: ReactNode
  children: ReactNode
}

/** Una parte della pagina della serie, con titolo e linea che la separa da quella prima. */
export function Sezione({ titolo, precisazione, nota, azione, children }: Props) {
  const id = useId()
  return (
    <section className={stile.sezione} aria-labelledby={id}>
      <div className={stile.testata}>
        <Title order={2} size="h4" id={id}>
          {titolo}
          {precisazione && (
            <>
              {' '}
              <span className={stile.precisazione}>{precisazione}</span>
            </>
          )}
        </Title>
        {nota !== undefined && (
          <Text className={stile.nota} size="sm" c="var(--tenue)">
            {nota}
          </Text>
        )}
        {azione}
      </div>
      {children}
    </section>
  )
}
