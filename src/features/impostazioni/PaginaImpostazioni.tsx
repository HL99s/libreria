import { useState } from 'react'
import { Button, SegmentedControl, Text, Title, useMantineColorScheme, type MantineColorScheme } from '@mantine/core'
import { inBreve } from '../../domain/riepilogo'
import { conGiorno, giorno } from '../../domain/testi'
import { dati } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { collegato, eliminaDaSolo, questo, soloQui } from '../../services/dispositivo'
import { chiaveDaRifare, problema, PASSEGGERO, sincronizza, stato } from '../../services/sincronizza'
import { FinestraChiave } from '../../shared/Chiave'
import { CHIAVE } from '../../shared/errori'
import { Esporta } from '../../shared/Esporta'
import { Importa } from '../../shared/Importa'
import { Voce } from '../../shared/Voce'
import { Scollega } from './Scollega'
import { Svuota } from './Svuota'

export function PaginaImpostazioni() {
  const scritta = useDeposito(stato)
  const errore = useDeposito(problema)
  const guasto = errore === scritta && !!scritta
  // senza keepTransitions inserirebbe un <style>, che la CSP blocca
  const { colorScheme, setColorScheme } = useMantineColorScheme({ keepTransitions: true })
  const [chiave, setChiave] = useState(false)
  const [esporta, setEsporta] = useState(false)
  const [importa, setImporta] = useState(false)
  const [scollega, setScollega] = useState(false)
  const [svuota, setSvuota] = useState(false)
  const contenuto = inBreve(useDeposito(dati))

  return (
    <>
      <Title order={1} mb="lg">
        Impostazioni
      </Title>
      <Voce
        affiancata
        titolo={collegato() ? 'Sincronizzazione' : 'Senza GitHub'}
        testo={
          collegato()
            ? `La collezione è in ${questo()} e su GitHub. Le modifiche si inviano da sole.`
            : `La collezione è solo in ${questo()}: se ne cancelli i dati, la perdi. Ogni tanto esportala.`
        }
        nota={
          collegato() ? (
            <Text
              role="status"
              fw={600}
              c={guasto ? (PASSEGGERO.test(scritta) ? 'var(--comprare)' : 'var(--rosso-testo)') : undefined}
            >
              {scritta}
            </Text>
          ) : (
            eliminaDaSolo() && (
              <Text fw={600} c="var(--comprare)">
                Se per 7 giorni usi il browser senza toccare questa app, la collezione viene eliminata. L'app aggiunta
                alla schermata Home non ha questo limite, ma parte vuota: esporta qui e importa lì.
              </Text>
            )
          )
        }
      >
        {/* con una chiave da rifare, riprovare non serve; `errore` resta mentre si ritenta, così il pulsante non cambia */}
        {chiaveDaRifare() || CHIAVE.test(errore) ? (
          <Button onClick={() => setChiave(true)}>
            {collegato() ? 'Inserisci una nuova chiave' : 'Collega GitHub'}
          </Button>
        ) : (
          <Button variant="default" onClick={sincronizza}>
            Sincronizza ora
          </Button>
        )}
      </Voce>
      {(contenuto || !collegato()) && (
        <Voce
          affiancata
          titolo="Copia della collezione"
          testo={
            collegato()
              ? 'Salva in un file tutte le collezioni, con o senza le foto.'
              : contenuto
                ? 'Salva in un file tutte le collezioni, o riprendile da un file già salvato.'
                : 'Riprendi le collezioni da un file già salvato.'
          }
        >
          {contenuto && (
            <Button variant="default" onClick={() => setEsporta(true)}>
              Esporta la collezione
            </Button>
          )}
          {/* con GitHub cambierebbe tutti i dispositivi: lì c'è `npm run ripristina` */}
          {!collegato() && (
            <Button variant="default" onClick={() => setImporta(true)}>
              Importa una copia
            </Button>
          )}
        </Voce>
      )}
      <Voce affiancata titolo="Tema">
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
      {collegato() ? (
        <Voce
          affiancata
          titolo="Scollega"
          testo={`Toglie da ${questo()} la chiave e la copia della collezione. Su GitHub non cambia nulla.`}
        >
          <Button variant="default" c="var(--rosso-testo)" onClick={() => setScollega(true)}>
            Scollega {questo()}
          </Button>
        </Voce>
      ) : (
        <>
          <Voce
            affiancata
            titolo="Schermata iniziale"
            testo={`Per scegliere di nuovo come usare l'app. La collezione resta in ${questo()}.`}
          >
            <Button variant="default" onClick={tornaAllInizio}>
              Torna alla schermata iniziale
            </Button>
          </Voce>
          {contenuto && (
            <Voce
              affiancata
              titolo="Elimina la collezione"
              testo={`Toglie da ${questo()} la collezione, che è salvata solo qui.`}
            >
              <Button variant="default" c="var(--rosso-testo)" onClick={() => setSvuota(true)}>
                Elimina da {questo()}
              </Button>
            </Voce>
          )}
        </>
      )}
      {__COMMIT__ && (
        <Text size="sm" c="var(--tenue)" mt="lg">
          Versione {conGiorno('del', giorno(new Date(__COMMIT__)))},{' '}
          {new Date(__COMMIT__).toLocaleTimeString('it-IT', { timeStyle: 'short' })}
        </Text>
      )}
      {chiave && <FinestraChiave chiudi={() => setChiave(false)} />}
      {esporta && <Esporta chiudi={() => setEsporta(false)} />}
      {importa && <Importa chiudi={() => setImporta(false)} />}
      {svuota && <Svuota contenuto={contenuto} chiudi={() => setSvuota(false)} />}
      {scollega && <Scollega chiudi={() => setScollega(false)} />}
    </>
  )
}

/** Non toglie nulla: "Continua senza GitHub" ritrova la collezione com'era. */
function tornaAllInizio() {
  soloQui.set(false)
  // la ricarica conserva lo scorrimento
  scrollTo(0, 0)
  location.reload()
}
