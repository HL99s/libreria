import { useState } from 'react'
import { Button, Chip, Drawer, Group, NumberInput, Stack, Text, TextInput } from '@mantine/core'
import { useChiudiConIndietro } from '../../comuni/indietro'
import { usePc } from '../../comuni/schermo'
import {
  aggiuntoIl,
  campiDi,
  edizioni,
  etichette,
  mancanti,
  salvaSerie,
  salvaVolume,
  ultimo,
} from '../../dominio/serie'
import { daElenco, dataEstesa, giorno } from '../../dominio/testi'
import { REGULAR, type Serie } from '../../dominio/tipi'
import { cambia } from '../../servizi/modifiche'
import { togliVolume } from './azioni'

const RAPIDE = [REGULAR, 'Variant', 'Limited', 'Deluxe', 'Box']

interface Props {
  id: string
  serie: Serie
  /** null = volume da scegliere */
  iniziale: number | null
  chiudi: () => void
}

/** Edizioni di un volume. Ogni tocco vale subito, non c'è niente da salvare. */
export function SchedaVolume({ id, serie: s, iniziale, chiudi }: Props) {
  useChiudiConIndietro(chiudi)
  const pc = usePc()
  // il volume tolto qui che ha reso la serie non più completa: se lo si rimette torna completa
  const [tolto, setTolto] = useState<number | null>(null)
  const [numero, setNumero] = useState<number | string>(() => iniziale ?? mancanti(s)[0] ?? ultimo(s) + 1)
  const n = Number(numero)
  const ho = n ? edizioni(s, n) : []
  const voglio = n ? etichette(s.cerca, n) : []
  const quando = n ? aggiuntoIl(s, n) : null
  // `s` = la serie come la si vede: si applica solo la differenza, senza toccare ciò che arriva da altri dispositivi
  function salva(campi: { ho?: string[]; voglio?: string[] }) {
    const nuove = { ho: (campi.ho ?? ho).join(','), voglio: (campi.voglio ?? voglio).join(',') }
    const rimesso = tolto === n && !!nuove.ho
    cambia(id, (x) => {
      const y = salvaVolume(x, n, nuove, false, s)
      return rimesso ? salvaSerie(y, { ...campiDi(y), conclusa: true }) : y
    })
    if (rimesso) setTolto(null)
    else if (s.conclusa && ho.length && !nuove.ho) setTolto(n)
  }

  return (
    <Drawer
      opened
      onClose={chiudi}
      position={pc ? 'right' : 'bottom'}
      size={pc ? 'sm' : '100%'}
      title={iniziale ? `Volume ${iniziale}` : 'Scegli volume ed edizione'}
      styles={{
        title: { fontWeight: 750, fontSize: 20 },
        // sul telefono è alto quanto serve, così il resto della pagina si vede ancora
        content: pc
          ? undefined
          : {
              height: 'auto',
              maxHeight: 'calc(100% - var(--alto) - 12px)',
              paddingBottom: 'env(safe-area-inset-bottom)',
              borderRadius: '14px 14px 0 0',
            },
      }}
    >
      <Stack gap="lg" pb="md">
        {iniziale === null && (
          <NumberInput
            label="Numero del volume"
            min={1}
            max={999}
            allowDecimal={false}
            clampBehavior="strict"
            value={numero}
            onChange={setNumero}
          />
        )}
        {n > 0 && (
          <>
            {quando && <Text c="var(--tenue)">In libreria dal {dataEstesa(giorno(quando))}</Text>}
            <Edizioni titolo="Ce l'ho" scelte={ho} cambia={(v) => salva({ ho: v })} />
            {tolto === n && <Text role="status">Senza questo volume la serie non è più segnata come completa.</Text>}
            {/* ciò che si ha già non si compra */}
            <Edizioni titolo="Da comprare" scelte={voglio} escluse={ho} cambia={(v) => salva({ voglio: v })} />
            {ho.length > 0 && (
              <Button
                variant="subtle"
                color="red"
                c="var(--rosso-testo)"
                onClick={() => {
                  togliVolume(id, n, s)
                  chiudi()
                }}
              >
                Non ho più questo volume
              </Button>
            )}
          </>
        )}
      </Stack>
    </Drawer>
  )
}

interface PropsEdizioni {
  titolo: string
  scelte: string[]
  escluse?: string[]
  cambia: (v: string[]) => void
}
function Edizioni({ titolo, scelte, escluse = [], cambia }: PropsEdizioni) {
  const [altra, setAltra] = useState('')
  const voci = [...new Set([...RAPIDE, ...scelte])].filter((e) => !escluse.includes(e))
  return (
    <div role="group" aria-label={titolo}>
      <Text fw={650} mb="xs">
        {titolo}
      </Text>
      <Chip.Group multiple value={scelte} onChange={cambia}>
        <Group gap="xs">
          {voci.map((e) => (
            <Chip key={e} value={e} size="md">
              {e}
            </Chip>
          ))}
        </Group>
      </Chip.Group>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          cambia(daElenco([...scelte, altra].join(',')))
          setAltra('')
        }}
      >
        <Group gap="xs" mt="sm" wrap="nowrap">
          <TextInput
            flex={1}
            aria-label={`Altra edizione: ${titolo}`}
            placeholder="Altra, es. Variant Natale"
            autoComplete="off"
            value={altra}
            onChange={(e) => setAltra(e.currentTarget.value)}
          />
          <Button type="submit" variant="default" disabled={!altra.trim()}>
            Aggiungi
          </Button>
        </Group>
      </form>
    </div>
  )
}
