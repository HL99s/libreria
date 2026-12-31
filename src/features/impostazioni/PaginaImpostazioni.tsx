import { useState, type ReactNode } from 'react'
import { Button, SegmentedControl, Text, Title, useMantineColorScheme, type MantineColorScheme } from '@mantine/core'
import { Link } from 'react-router'
import { inBreve } from '../../domain/riepilogo'
import { dati } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { collegato, eliminaDaSolo } from '../../services/dispositivo'
import { chiaveDaRifare, problema, SENZA_RETE, sincronizza, stato } from '../../services/sincronizza'
import { Esporta } from './Esporta'
import stile from './PaginaImpostazioni.module.css'
import { Scollega } from './Scollega'
import { Svuota } from './Svuota'

export function PaginaImpostazioni() {
  const scritta = useDeposito(stato)
  const guasto = useDeposito(problema) === scritta && !!scritta
  // senza keepTransitions inserirebbe un <style>, che la CSP blocca
  const { colorScheme, setColorScheme } = useMantineColorScheme({ keepTransitions: true })
  const [esporta, setEsporta] = useState(false)
  const [scollega, setScollega] = useState(false)
  const [svuota, setSvuota] = useState(false)
  const contenuto = inBreve(useDeposito(dati))

  return (
    <>
      <Title order={1} mb="lg">
        Impostazioni
      </Title>
      <Voce
        titolo="Sincronizzazione"
        testo={
          collegato()
            ? guasto
              ? 'La collezione è salvata su questo dispositivo. La copia su GitHub potrebbe non essere aggiornata.'
              : 'La collezione è salvata su questo dispositivo e su GitHub.'
            : 'La collezione è solo in questo browser: se ne cancelli i dati la perdi. Ogni tanto esportala.'
        }
      >
        {!collegato() && eliminaDaSolo() && (
          <Text fw={600} c="var(--comprare)">
            Se per 7 giorni usi il browser senza toccare questa app, Safari elimina la collezione. L'app aggiunta alla
            schermata Home non ha questo limite, ma parte vuota.
          </Text>
        )}
        {collegato() && (
          <Text
            role="status"
            fw={600}
            c={guasto ? (SENZA_RETE.test(scritta) ? 'var(--comprare)' : 'var(--rosso-testo)') : undefined}
          >
            {scritta}
          </Text>
        )}
        {/* con una chiave da rifare, riprovare non serve */}
        {chiaveDaRifare() ? (
          <Button component={Link} to="/chiave">
            {collegato() ? 'Inserisci una nuova chiave' : 'Collega GitHub'}
          </Button>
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
      {contenuto && (
        <Voce titolo="Copia della collezione" testo="Salva in un file tutte le collezioni, con o senza le foto.">
          <Button variant="default" onClick={() => setEsporta(true)}>
            Esporta la collezione
          </Button>
        </Voce>
      )}
      {collegato() ? (
        <Voce titolo="Questo dispositivo" testo="Toglie da questo browser la chiave e la copia della collezione.">
          <Button variant="default" c="var(--rosso-testo)" onClick={() => setScollega(true)}>
            Scollega questo dispositivo
          </Button>
        </Voce>
      ) : (
        contenuto && (
          <Voce titolo="Questo dispositivo" testo="Toglie da questo browser la collezione, che è salvata solo qui.">
            <Button variant="default" c="var(--rosso-testo)" onClick={() => setSvuota(true)}>
              Svuota questo dispositivo
            </Button>
          </Voce>
        )
      )}
      {esporta && <Esporta chiudi={() => setEsporta(false)} />}
      {svuota && <Svuota contenuto={contenuto} chiudi={() => setSvuota(false)} />}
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
