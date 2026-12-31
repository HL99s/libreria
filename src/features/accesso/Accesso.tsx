import { useState } from 'react'
import { Button, Title } from '@mantine/core'
import { apriDemo, inDemo } from '../../demo/barriera'
import { inBreve } from '../../domain/riepilogo'
import { dati } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { questo, soloQui } from '../../services/dispositivo'
import { ModuloChiave } from '../../shared/Chiave'
import { Importa } from '../../shared/Importa'
import { Voce } from '../../shared/Voce'
import stile from './Accesso.module.css'

/** La schermata iniziale: si sceglie dove sta la collezione. */
export function Accesso({ entra }: { entra: () => void }) {
  const [importa, setImporta] = useState(false)
  // c'è se si è tornati qui dalle Impostazioni
  const contenuto = inBreve(useDeposito(dati))
  function senzaGitHub() {
    soloQui.set(true)
    entra()
  }

  return (
    <main className={stile.accesso}>
      <Title order={1} mb="md">
        Libreria
      </Title>
      <Voce titolo="Con GitHub" testo="La stessa collezione su tutti i tuoi dispositivi.">
        <ModuloChiave fatto={entra} />
      </Voce>
      <Voce
        titolo="Senza GitHub"
        testo={
          contenuto
            ? `In ${questo()} c'è già una collezione: ${contenuto}.`
            : `La collezione resta solo in ${questo()}: se ne cancelli i dati, la perdi.`
        }
      >
        <Button variant="default" onClick={senzaGitHub}>
          Continua senza GitHub
        </Button>
        <Button variant="default" onClick={() => setImporta(true)}>
          Importa una copia
        </Button>
      </Voce>
      {!inDemo && (
        <Voce titolo="Demo" testo="Una collezione inventata, per fare prove. La tua non cambia.">
          <Button variant="default" onClick={apriDemo}>
            Apri la demo
          </Button>
        </Voce>
      )}
      {importa && <Importa chiudi={() => setImporta(false)} fatto={senzaGitHub} />}
    </main>
  )
}
