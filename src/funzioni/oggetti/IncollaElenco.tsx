import { useState } from 'react'
import { Button, Group, Stack, Text, Textarea } from '@mantine/core'
import { useOggetti } from '../../comuni/collezione'
import { Conferma } from '../../comuni/Conferma'
import { Finestra, Fondo } from '../../comuni/Finestra'
import { daIncollato } from '../../dominio/oggetti'
import type { TipoOggetto } from '../../dominio/tipi'
import { aggiungiElenco } from './azioni'
import stile from './IncollaElenco.module.css'

const ESEMPI = { funko: 'Goku #09\nLuffy 98', lego: '75192 Millennium Falcon\nFiat 500 10271' }

/** Aggiunge molti pezzi insieme da un testo, uno per riga. Prima di aggiungerli mostra come li ha capiti. */
export function IncollaElenco({ tipo, chiudi }: { tipo: TipoOggetto; chiudi: () => void }) {
  const presenti = useOggetti(tipo)
  const [testo, setTesto] = useState('')
  const [uscita, setUscita] = useState(false)
  const { nuovi, ripetuti } = daIncollato(testo, presenti)
  const senza = nuovi.filter((x) => !x.numero).length
  const conta = [
    `Da aggiungere: ${nuovi.length}`,
    ripetuti && `già presenti o ripetuti: ${ripetuti}`,
    senza && `senza numero: ${senza}`,
  ]
  return (
    <Finestra
      titolo="Incolla un elenco"
      chiudi={() => (testo.trim() ? setUscita(true) : chiudi())}
      modulo
      coperta={uscita}
    >
      <Stack>
        <Textarea
          label="Un pezzo per riga, con nome e numero"
          placeholder={ESEMPI[tipo]}
          data-autofocus
          rows={7}
          value={testo}
          onChange={(e) => setTesto(e.currentTarget.value)}
        />
        <Text role="status" size="sm" c="var(--tenue)">
          {testo.trim()
            ? conta.filter(Boolean).join(' · ')
            : 'Qui sotto vedrai come viene letto, prima di aggiungerlo.'}
        </Text>
        {nuovi.length > 0 && (
          <ul className={stile.anteprima} aria-label="Anteprima">
            {nuovi.map(({ nome, numero }) => (
              <li key={numero + '|' + nome}>
                {numero ? <b>{numero}</b> : <span className={stile.manca}>nessuno</span>}
                <span>{nome}</span>
              </li>
            ))}
          </ul>
        )}
        <Fondo>
          <Group justify="flex-end">
            <Button
              disabled={!nuovi.length}
              onClick={() => {
                chiudi()
                aggiungiElenco(tipo, nuovi)
              }}
            >
              {nuovi.length ? `Aggiungi ${nuovi.length}` : 'Aggiungi'}
            </Button>
          </Group>
        </Fondo>
      </Stack>
      {uscita && (
        <Conferma
          titolo="Elenco non aggiunto"
          no="Continua"
          si="Esci senza aggiungere"
          chiudi={() => setUscita(false)}
          conferma={chiudi}
        >
          Se esci ora perdi quello che hai scritto.
        </Conferma>
      )}
    </Finestra>
  )
}
