import { useState, type ReactNode } from 'react'
import { Button, SegmentedControl, Text, Title, useMantineColorScheme, type MantineColorScheme } from '@mantine/core'
import { useEsci } from '../../comuni/accesso'
import { aggiorna, nuovaVersione } from '../../servizi/aggiornamento'
import { useDeposito } from '../../servizi/deposito'
import { collegato } from '../../servizi/dispositivo'
import { chiaveDaRifare, sincronizza, stato } from '../../servizi/sincronizza'
import stile from './PaginaImpostazioni.module.css'
import { Scollega } from './Scollega'

export function PaginaImpostazioni() {
  const scritta = useDeposito(stato)
  const daAggiornare = useDeposito(nuovaVersione)
  const esci = useEsci()
  // senza keepTransitions inserirebbe un <style>, che la CSP blocca
  const { colorScheme, setColorScheme } = useMantineColorScheme({ keepTransitions: true })
  const [scollega, setScollega] = useState(false)

  return (
    <>
      <Title order={1} mb="lg">
        Impostazioni
      </Title>
      {/* per chi ha scelto "Più tardi" */}
      {daAggiornare && (
        <Voce titolo="Nuova versione" testo="È pronta una nuova versione di Libreria.">
          <Button onClick={aggiorna}>Aggiorna</Button>
        </Voce>
      )}
      <Voce
        titolo="Sincronizzazione"
        testo={
          collegato()
            ? 'La collezione è salvata su questo dispositivo e su GitHub.'
            : 'La collezione è solo su questo dispositivo. Collega GitHub per averla anche su altri dispositivi.'
        }
      >
        {collegato() && (
          <Text role="status" fw={600}>
            {scritta}
          </Text>
        )}
        {/* con una chiave da rifare, riprovare non serve */}
        {chiaveDaRifare() ? (
          <Button onClick={esci}>{collegato() ? 'Inserisci una nuova chiave' : 'Collega GitHub'}</Button>
        ) : (
          <Button variant="default" onClick={sincronizza}>
            Sincronizza ora
          </Button>
        )}
      </Voce>
      <Voce titolo="Tema">
        <SegmentedControl
          aria-label="Tema"
          size="md"
          value={colorScheme}
          onChange={(v) => setColorScheme(v as MantineColorScheme)}
          data={[
            { value: 'auto', label: 'Automatico' },
            { value: 'light', label: 'Chiaro' },
            { value: 'dark', label: 'Scuro' },
          ]}
        />
      </Voce>
      {/* senza chiave la collezione è solo qui: toglierla vorrebbe dire perderla */}
      {collegato() && (
        <Voce titolo="Questo dispositivo" testo="Toglie da questo browser la chiave e la copia della collezione.">
          <Button variant="default" c="var(--rosso-testo)" onClick={() => setScollega(true)}>
            Scollega questo dispositivo
          </Button>
        </Voce>
      )}
      {scollega && <Scollega chiudi={() => setScollega(false)} />}
    </>
  )
}

function Voce({ titolo, testo, children }: { titolo: string; testo?: string; children: ReactNode }) {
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
