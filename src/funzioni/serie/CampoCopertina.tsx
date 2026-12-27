import { useRef, useState } from 'react'
import { Button, FileButton, Group, Stack, Text } from '@mantine/core'
import { Copertina } from '../../comuni/Copertina'
import type { Serie } from '../../dominio/tipi'
import { riduci, useCopertina } from '../../servizi/copertine'
import { collegato } from '../../servizi/dispositivo'
import stile from './CampoCopertina.module.css'

/** undefined = invariata, null = tolta, altrimenti l'immagine scelta. */
export type Scelta = { blob: Blob; src: string } | null | undefined

interface Props {
  titolo: string
  /** La serie com'era all'apertura, se non è nuova. */
  serie?: Serie
  scelta: Scelta
  setScelta: (s: Scelta) => void
  /** La foto scelta è ancora in lettura: finché dura non si può salvare. */
  lettura: boolean
  setLettura: (v: boolean) => void
}

export function CampoCopertina({ titolo, serie, scelta, setScelta, lettura, setLettura }: Props) {
  const [errore, setErrore] = useState('')
  // così si può scegliere di nuovo lo stesso file
  const azzera = useRef<() => void>(null)
  const attuale = useCopertina(serie?.cop)
  const src = scelta ? scelta.src : scelta === undefined ? attuale : undefined

  async function scegli(file: File | null) {
    azzera.current?.()
    if (!file) return
    setLettura(true)
    try {
      const blob = await riduci(file)
      setErrore('')
      setScelta({ blob, src: URL.createObjectURL(blob) })
    } catch {
      setErrore('Non riesco a leggere questa immagine.')
    }
    setLettura(false)
  }

  return (
    <div className={stile.campo} role="group" aria-label="Copertina">
      <Copertina titolo={titolo || '?'} src={src} />
      <Stack gap="xs" align="flex-start">
        {collegato() ? (
          <Group gap="xs">
            <FileButton resetRef={azzera} accept="image/jpeg,image/png,image/webp" onChange={scegli}>
              {(props) => (
                <Button variant="default" disabled={lettura} {...props}>
                  Scegli copertina
                </Button>
              )}
            </FileButton>
            {src && (
              <Button variant="subtle" color="gray" c="var(--inchiostro)" onClick={() => setScelta(null)}>
                Togli
              </Button>
            )}
          </Group>
        ) : (
          <Text size="sm">Per cambiare la copertina, collega GitHub dalle Impostazioni.</Text>
        )}
        {scelta === undefined && serie?.cop && serie.copOr && (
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
