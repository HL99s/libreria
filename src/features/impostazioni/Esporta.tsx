import { useEffect, useRef, useState } from 'react'
import { Button, Stack, Switch, Text } from '@mantine/core'
import { copertineDi } from '../../domain/esportazione'
import { dati } from '../../services/archivio'
import { collegato } from '../../services/dispositivo'
import { consegna, preparaCopia, type Copia } from '../../services/esporta'
import { Finestra } from '../../shared/Finestra'

const quante = (n: number) => (n === 1 ? '1 foto' : n + ' foto')

/** Salva la collezione in un file, con o senza le foto. */
export function Esporta({ chiudi }: { chiudi: () => void }) {
  const [d] = useState(() => dati.get())
  const totale = copertineDi(d).length
  const [foto, setFoto] = useState(totale > 0)
  const [fatte, setFatte] = useState<number>()
  const [copia, setCopia] = useState<Copia>()
  const [errore, setErrore] = useState(false)
  // chiusa la finestra non si salva più nulla
  const fermo = useRef(new AbortController())
  useEffect(() => {
    const c = new AbortController()
    fermo.current = c
    return () => c.abort()
  }, [])

  async function salva(c: Copia) {
    if (await consegna(c.file)) chiudi()
  }
  async function prepara() {
    const { signal } = fermo.current
    setErrore(false)
    setFatte(0)
    try {
      const c = await preparaCopia(d, foto, setFatte, signal)
      if (signal.aborted) return
      setCopia(c)
      // prima di "Condividi", che resta aperto finché non si sceglie
      setFatte(undefined)
      // se manca qualcosa lo si dice prima di salvare
      if (!c.mancanti) await salva(c)
    } catch {
      setErrore(true)
    } finally {
      setFatte(undefined)
    }
  }

  const lavoro = fatte !== undefined
  const mancanti = copia?.mancanti
  // senza GitHub non c'è da dove riprenderle
  const riprova = !!mancanti && collegato()
  return (
    <Finestra titolo="Esporta la collezione" chiudi={chiudi}>
      <Stack>
        <p>
          Crea un file .zip con tutte le collezioni, da conservare dove vuoi. Qui non cambia nulla
          {collegato() && ', e la chiave di GitHub non è compresa'}.
        </p>
        {totale > 0 && (
          <Switch
            label="Comprendi le foto"
            description={`${quante(totale)}: il file è molto più grande. Senza, contiene solo i dati.`}
            checked={foto}
            disabled={lavoro}
            onChange={(e) => {
              setFoto(e.currentTarget.checked)
              setCopia(undefined)
            }}
          />
        )}
        {/* il posto c'è sempre, altrimenti i pulsanti si spostano sotto il dito */}
        <Text role="status" mih="3.1em" c={mancanti || errore ? 'var(--rosso-testo)' : 'var(--tenue)'}>
          {errore
            ? 'Non riesco a creare il file. Riprova.'
            : lavoro
              ? foto && `Preparo le foto: ${fatte} di ${totale}`
              : mancanti
                ? `Foto non disponibili: ${mancanti} su ${totale}. ${riprova ? 'Controlla la connessione e riprova, o salva senza.' : 'Il file non le avrà.'}`
                : copia && 'Il file è pronto.'}
        </Text>
        <Stack gap="xs">
          <Button loading={lavoro} onClick={() => (copia && !riprova ? salva(copia) : prepara())}>
            {riprova ? 'Riprova' : mancanti ? 'Salva lo stesso' : copia ? 'Salva il file' : 'Esporta'}
          </Button>
          {copia && riprova && !lavoro && (
            <Button variant="default" onClick={() => salva(copia)}>
              Salva lo stesso
            </Button>
          )}
          <Button variant="default" onClick={chiudi}>
            Annulla
          </Button>
        </Stack>
      </Stack>
    </Finestra>
  )
}
