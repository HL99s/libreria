import { useEffect, useRef, useState } from 'react'
import { Box, Button, FileButton, Stack, Text } from '@mantine/core'
import { COLLEZIONI, diSerie, NOMI_COLLEZIONI, parte, type Collezione } from '../domain/collezioni'
import { cosaCambia, FileNonValido, sostituisci } from '../domain/importazione'
import { inBreve } from '../domain/riepilogo'
import { dati } from '../services/archivio'
import { useDeposito } from '../services/deposito'
import { collegato, questo } from '../services/dispositivo'
import { importa, leggiCopia, rimetti, type CopiaLetta } from '../services/importa'
import { Esporta } from './Esporta'
import { Finestra } from './Finestra'
import { avvisa } from './messaggio'

/** Riporta la collezione com'è in un file esportato. Si usa solo senza GitHub. */
export function Importa({ chiudi }: { chiudi: () => void }) {
  const [copia, setCopia] = useState<CopiaLetta>()
  const [errore, setErrore] = useState('')
  const [lavoro, setLavoro] = useState(false)
  const [esporta, setEsporta] = useState(false)
  // così si può scegliere di nuovo lo stesso file
  const azzera = useRef<() => void>(null)
  // chiusa la finestra non si importa più
  const fermo = useRef(new AbortController())
  useEffect(() => {
    const c = new AbortController()
    fermo.current = c
    return () => c.abort()
  }, [])
  const ora = useDeposito(dati)
  const piena = !!inBreve(ora)

  async function prova(f: () => Promise<void>, altrimenti: string) {
    setLavoro(true)
    try {
      await f()
      setErrore('')
    } catch (e) {
      setErrore(e instanceof FileNonValido ? e.message : altrimenti)
    }
    setLavoro(false)
  }
  function scegli(f: File | null) {
    azzera.current?.()
    if (!f) return
    // ciò che c'è resta finché il file è letto, altrimenti la finestra si rimpicciolisce e si riapre
    void prova(async () => {
      const letta = await leggiCopia(f).catch((e) => {
        setCopia(undefined)
        throw e
      })
      setCopia(letta)
    }, 'Non riesco a leggere questo file.')
  }
  const conferma = (c: CopiaLetta) =>
    prova(async () => {
      const prima = await importa(c, fermo.current.signal)
      avvisa('Collezione importata', () => {
        // collegata la chiave nel frattempo, la collezione è un'altra
        if (!collegato()) rimetti(prima)
      })
      chiudi()
    }, `Non sono riuscito a importare: forse in ${questo()} non c'è abbastanza spazio. Non è cambiato nulla.`)

  return (
    <Finestra titolo="Importa una copia" chiudi={chiudi} coperta={esporta}>
      <Stack>
        <p>Scegli il file .zip creato con "Esporta la collezione". La collezione tornerà com'è nel file.</p>
        {/* vuoto non deve contare come una riga: resta lo spazio di una sola distanza */}
        <Box role="status" mt={errore || copia ? undefined : 'calc(-1 * var(--mantine-spacing-md))'}>
          {errore && <Text c="var(--rosso-testo)">{errore}</Text>}
          {copia && !errore && <Contenuto copia={copia} />}
        </Box>
        <Stack gap="xs">
          <FileButton resetRef={azzera} accept=".zip,application/zip" onChange={scegli}>
            {(p) => (
              <Button variant={copia ? 'default' : 'filled'} loading={lavoro} {...p}>
                {copia ? 'Scegli un altro file' : 'Scegli il file'}
              </Button>
            )}
          </FileButton>
          {copia && piena && (
            <Button variant="default" disabled={lavoro} onClick={() => setEsporta(true)}>
              Esporta prima quella di adesso
            </Button>
          )}
          {copia && (
            <Button color={piena ? 'red.9' : undefined} disabled={lavoro} onClick={() => conferma(copia)}>
              {piena ? 'Sostituisci' : 'Importa'}
            </Button>
          )}
          {/* finita la lettura, al suo posto arriva il pulsante che importa */}
          <Button variant="default" disabled={lavoro && !copia} onClick={chiudi}>
            Annulla
          </Button>
        </Stack>
      </Stack>
      {esporta && <Esporta chiudi={() => setEsporta(false)} />}
    </Finestra>
  )
}

/** "manga" e "light novel" sono nomi comuni, Funko Pop e LEGO no. */
const nomeInFrase = (c: Collezione) => (diSerie(c) ? COLLEZIONI[c].nome.toLowerCase() : COLLEZIONI[c].nome)

/** Cosa c'è nel file e cosa si perde. */
function Contenuto({ copia }: { copia: CopiaLetta }) {
  const ora = useDeposito(dati)
  const { via, cambiate, volumi } = cosaCambia(ora, sostituisci(ora, copia.dati, copia.presenti))
  const restano = NOMI_COLLEZIONI.filter((c) => {
    const p = parte(ora, c)
    return !copia.presenti.includes(c) && inBreve({ serie: {}, ...p })
  })
  return (
    <Stack gap="xs">
      <Text>
        Nel file: <b>{inBreve(copia.dati) || 'nulla'}</b>
        {copia.foto.size > 0 && `, con ${copia.foto.size} foto`}.
      </Text>
      {copia.senzaFoto > 0 && <Text c="var(--tenue)">Foto non incluse: {copia.senzaFoto}.</Text>}
      {restano.length > 0 && (
        <Text c="var(--tenue)">Non sono nel file e restano come sono: {restano.map(nomeInFrase).join(', ')}.</Text>
      )}
      {via && (
        <Text c="var(--rosso-testo)" fw={600}>
          Qui c'è qualcosa che nel file non c'è, e lo perdi: {via}.
        </Text>
      )}
      {cambiate > 0 && (
        <Text c={volumi ? 'var(--rosso-testo)' : undefined} fw={600}>
          Voci che tornano com'erano: {cambiate}
          {volumi > 0 && `, con ${volumi === 1 ? '1 volume' : volumi + ' volumi'} in meno`}.
        </Text>
      )}
    </Stack>
  )
}
