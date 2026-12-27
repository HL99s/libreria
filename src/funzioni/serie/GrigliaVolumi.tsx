import { Button, Title, UnstyledButton } from '@mantine/core'
import { IconPlus, IconShoppingBag, IconStarFilled } from '@tabler/icons-react'
import { completa, daComprare, edizioni, possedute, ultimo } from '../../dominio/serie'
import { ilNumero } from '../../dominio/testi'
import { REGULAR, type Serie } from '../../dominio/tipi'
import { compraVolume, segnaVolume } from './azioni'
import stile from './GrigliaVolumi.module.css'

interface Props {
  id: string
  serie: Serie
  apri: (n: number | 'altro') => void
}

/** Come si possiede un volume; undefined se manca. */
function tipoDi(edizioni: string[]) {
  const regular = edizioni.includes(REGULAR)
  const speciale = edizioni.some((e) => e !== REGULAR)
  return regular && speciale ? 'entrambe' : speciale ? 'speciale' : regular ? 'regular' : undefined
}

/** Un tocco su un volume che manca lo segna; su uno posseduto ne apre le edizioni, così non si toglie per sbaglio. */
export function GrigliaVolumi({ id, serie: s, apri }: Props) {
  const speciali = possedute(s)
    .map((n): [number, string[]] => [n, edizioni(s, n)])
    .filter(([, e]) => e.some((x) => x !== REGULAR))
  const acquisti = daComprare(s)
  const voluti = new Set(acquisti.map(([n]) => n))
  // si vedono anche quelli da comprare oltre l'ultimo posseduto
  const fine = Math.max(ultimo(s), ...voluti)

  function tocca(n: number) {
    if (edizioni(s, n).length) return apri(n)
    // se è da comprare vale quell'edizione; con più di una si sceglie
    const volute = acquisti.filter(([x]) => x === n).map(([, e]) => e)
    if (volute.length > 1) apri(n)
    else segnaVolume(id, n, volute[0])
  }

  return (
    <>
      <ul className={stile.griglia} aria-label="Volumi">
        {Array.from({ length: fine }, (_, i) => i + 1).map((n) => {
          const e = edizioni(s, n)
          const ho = tipoDi(e)
          const stato = [e.join(', ') || 'manca', voluti.has(n) && 'da comprare'].filter(Boolean).join(', ')
          return (
            <li key={n}>
              <UnstyledButton
                className={stile.volume}
                data-ho={ho}
                data-voglio={(!e.length && voluti.has(n)) || undefined}
                aria-label={`Volume ${n}: ${stato}`}
                onClick={() => tocca(n)}
              >
                {n}
                {ho && ho !== 'regular' && <IconStarFilled className={stile.segno} aria-hidden="true" />}
                {voluti.has(n) && <IconShoppingBag className={`${stile.segno} ${stile.voglio}`} aria-hidden="true" />}
              </UnstyledButton>
            </li>
          )
        })}
        {!completa(s) && (
          <li>
            <UnstyledButton
              className={`${stile.volume} ${stile.nuovo}`}
              aria-label={`Aggiungi il volume ${fine + 1}`}
              onClick={() => segnaVolume(id, fine + 1)}
            >
              <IconPlus size={16} aria-hidden="true" />
              {fine + 1}
            </UnstyledButton>
          </li>
        )}
      </ul>
      <ul className={stile.legenda} aria-label="Legenda">
        <li>
          <i className={stile.volume} data-ho="regular" />
          Regular
        </li>
        <li>
          <i className={stile.volume} data-ho="speciale">
            <IconStarFilled size={10} />
          </i>
          Speciale
        </li>
        <li>
          <i className={stile.volume} data-ho="entrambe">
            <IconStarFilled size={10} />
          </i>
          Entrambe
        </li>
        <li>
          <i className={stile.volume} data-voglio>
            <IconShoppingBag size={12} />
          </i>
          Da comprare
        </li>
        <li>
          <i className={stile.volume} />
          Manca
        </li>
      </ul>
      {speciali.length > 0 && (
        <section className={stile.speciali} aria-labelledby="speciali">
          <Title order={2} size="h5" id="speciali">
            Edizioni speciali
          </Title>
          <dl>
            {speciali.map(([n, e]) => (
              <div key={n}>
                <dt>{n}</dt>
                <dd>{e.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div className={stile.azioni}>
        {!completa(s) && (
          <Button
            variant="default"
            leftSection={<IconShoppingBag size={18} aria-hidden="true" />}
            onClick={() => compraVolume(id, fine + 1)}
          >
            {`Metti ${ilNumero(fine + 1)} in "Da comprare"`}
          </Button>
        )}
        <Button variant="default" onClick={() => apri('altro')}>
          Scegli volume ed edizione
        </Button>
      </div>
    </>
  )
}
