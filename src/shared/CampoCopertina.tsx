import { useEffect, useRef, useState } from 'react'
import { Button, FileButton, Group, Stack, Text } from '@mantine/core'
import { diSerie, type Collezione } from '../domain/collezioni'
import { inviaCopertina, riduci, useCopertina } from '../services/copertine'
import { collegato } from '../services/dispositivo'
import { Errore } from '../services/github'
import { Copertina } from './Copertina'
import stile from './CampoCopertina.module.css'

/** undefined = invariata, null = tolta, altrimenti l'immagine scelta. */
type Scelta = { blob: Blob; src: string } | null | undefined

/** La copertina scelta in un modulo, che si invia solo al salvataggio. */
export function useSceltaCopertina() {
  const [scelta, setScelta] = useState<Scelta>()
  const [guasto, setGuasto] = useState('')
  const [invio, setInvio] = useState(false)
  /** La foto scelta è ancora in lettura: finché dura non si può salvare. */
  const [lettura, setLettura] = useState(false)
  // se durante l'invio la finestra viene chiusa, non si salva più nulla
  const montata = useRef(true)
  useEffect(() => {
    montata.current = true
    return () => void (montata.current = false)
  }, [])

  /** Il nome del file nuovo, `null` se è stata tolta, `undefined` se è invariata; `false` = non salvare. */
  async function invia(collezione: Collezione, titolo: string): Promise<string | null | undefined | false> {
    if (!scelta) return scelta
    setInvio(true)
    setGuasto('')
    let nome: string | false = false
    try {
      nome = await inviaCopertina(collezione, titolo, scelta.blob)
    } catch (x) {
      const [Nome, nuova] = diSerie(collezione) ? ['Copertina', 'copertina'] : ['Foto', 'foto']
      setGuasto(
        (x instanceof Errore ? x.message : `${Nome} non inviata`) +
          `. Riprova, oppure rinuncia alla ${nuova} nuova e salva il resto.`,
      )
    }
    if (!montata.current) return false
    setInvio(false)
    return nome
  }

  return {
    scelta,
    scegli: (s: Scelta) => {
      setScelta(s)
      setGuasto('')
    },
    lettura,
    setLettura,
    guasto,
    occupata: invio || lettura,
    cambiata: scelta !== undefined,
    invia,
  }
}

interface Props {
  titolo: string
  /** Com'era all'apertura. */
  file?: string
  /** È quella dell'edizione originale, da sostituire. */
  originale?: boolean
  /** Come si chiama: "copertina" o "foto". */
  nome?: 'copertina' | 'foto'
  copertina: ReturnType<typeof useSceltaCopertina>
}

export function CampoCopertina({ titolo, file, originale, nome = 'copertina', copertina }: Props) {
  const { scelta, scegli, lettura, setLettura } = copertina
  const [errore, setErrore] = useState('')
  // così si può scegliere di nuovo lo stesso file
  const azzera = useRef<() => void>(null)
  const attuale = useCopertina(file)
  const src = scelta ? scelta.src : scelta === undefined ? attuale : undefined

  async function leggi(f: File | null) {
    azzera.current?.()
    if (!f) return
    setLettura(true)
    try {
      const blob = await riduci(f)
      setErrore('')
      scegli({ blob, src: URL.createObjectURL(blob) })
    } catch {
      setErrore('Non riesco a leggere questa immagine.')
    }
    setLettura(false)
  }

  return (
    <div className={stile.campo} role="group" aria-label={nome === 'foto' ? 'Foto' : 'Copertina'}>
      <Copertina titolo={titolo || '?'} src={src} quadrata={nome === 'foto'} />
      <Stack gap="xs" align="flex-start">
        {collegato() ? (
          <Group gap="xs">
            <FileButton resetRef={azzera} accept="image/jpeg,image/png,image/webp" onChange={leggi}>
              {(props) => (
                <Button variant="default" disabled={lettura} {...props}>
                  Scegli {nome}
                </Button>
              )}
            </FileButton>
            {scelta !== undefined && file ? (
              // breve: più lungo andrebbe a capo, sotto il dito che ha appena toccato "Togli"
              <Button
                variant="subtle"
                color="gray"
                c="var(--inchiostro)"
                aria-label="Rimetti quella di prima"
                onClick={() => scegli(undefined)}
              >
                Rimetti
              </Button>
            ) : (
              src && (
                <Button
                  variant="subtle"
                  color="gray"
                  c="var(--inchiostro)"
                  onClick={() => scegli(file ? null : undefined)}
                >
                  Togli
                </Button>
              )
            )}
          </Group>
        ) : (
          <Text size="sm">Per cambiare la {nome}, collega GitHub dalle Impostazioni.</Text>
        )}
        {scelta === undefined && file && originale && (
          <Text size="sm" c="var(--tenue)">
            È quella dell'edizione originale: puoi sostituirla con una foto.
          </Text>
        )}
        {errore && (
          <Text role="alert" size="sm" c="var(--rosso-testo)">
            {errore}
          </Text>
        )}
      </Stack>
    </div>
  )
}
