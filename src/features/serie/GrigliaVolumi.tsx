import { useRef, useState, type MouseEvent } from 'react'
import { Button, UnstyledButton } from '@mantine/core'
import { IconPencil, IconPlus, IconShoppingBag, IconStarFilled } from '@tabler/icons-react'
import { completa, daComprare, edizioni, etichette, possedute, ultimoSegnato } from '../../domain/serie'
import { situazione } from '../../domain/situazione'
import { REGULAR, type Serie } from '../../domain/tipi'
import { segnaVolume } from './azioni'
import stile from './GrigliaVolumi.module.css'
import { Sezione } from './Sezione'

interface Props {
  id: string
  serie: Serie
  apri: (n: number) => void
  aggiungi: () => void
  /** Apre la finestra per cambiare un'edizione speciale o un extra (`n` = ''). */
  modifica: (n: number | '', nome: string) => void
}

/** Come si possiede un volume; undefined se manca. */
function tipoDi(edizioni: string[]) {
  const regular = edizioni.includes(REGULAR)
  const speciale = edizioni.some((e) => e !== REGULAR)
  return regular && speciale ? 'entrambe' : speciale ? 'speciale' : regular ? 'regular' : undefined
}

/** Un tocco su un volume che manca lo segna; su uno posseduto o da comprare ne apre le edizioni. */
export function GrigliaVolumi({ id, serie: s, apri, aggiungi, modifica }: Props) {
  const segnato = useRef({ n: 0, quando: 0 })
  const speciali = possedute(s)
    .map((n): [number, string[]] => [n, etichette(s.ed, n)])
    .filter(([, e]) => e.length)
  const { totale, diCui, numeri } = situazione(s)
  const extra = etichette(s.ed, '')
  const voluti = new Set(daComprare(s).map(([n]) => n))
  // si vedono anche quelli da comprare oltre l'ultimo posseduto
  const fine = ultimoSegnato(s)
  const tutta = completa(s)
  // segnandola completa il posto del volume da aggiungere resta fino all'uscita: se era da solo su una riga, la
  // pagina si accorcerebbe sotto il dito
  const [posto, setPosto] = useState(!tutta)
  if (!tutta && !posto) setPosto(true)

  function segna(ev: MouseEvent, n: number) {
    segnato.current = { n, quando: ev.timeStamp }
    segnaVolume(id, n)
  }
  function tocca(ev: MouseEvent, n: number) {
    // un doppio tocco vale uno: il secondo aprirebbe la finestra del volume appena segnato
    if (segnato.current.n === n && ev.timeStamp - segnato.current.quando < 500) return
    if (edizioni(s, n).length || voluti.has(n)) apri(n)
    else segna(ev, n)
  }

  return (
    <>
      <Sezione
        titolo={totale}
        precisazione={diCui}
        nota={numeri}
        azione={
          <Button
            variant="default"
            leftSection={<IconPlus size={18} aria-hidden="true" />}
            aria-label="Aggiungi un volume o un extra"
            onClick={aggiungi}
          >
            Aggiungi
          </Button>
        }
      >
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
                  onClick={(ev) => tocca(ev, n)}
                >
                  {n}
                  {ho && ho !== 'regular' && <IconStarFilled className={stile.segno} aria-hidden="true" />}
                  {voluti.has(n) && <IconShoppingBag className={`${stile.segno} ${stile.voglio}`} aria-hidden="true" />}
                </UnstyledButton>
              </li>
            )
          })}
          {tutta ? (
            posto && <li className={stile.posto} aria-hidden="true" />
          ) : (
            <li>
              <UnstyledButton
                className={`${stile.volume} ${stile.nuovo}`}
                aria-label={`Aggiungi il volume ${fine + 1}`}
                onClick={(ev) => segna(ev, fine + 1)}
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
      </Sezione>
      {(speciali.length > 0 || extra.length > 0) && (
        <div className={stile.elenchi}>
          {speciali.length > 0 && (
            <Sezione titolo="Edizioni speciali">
              <dl>
                {speciali.map(([n, e]) => (
                  <div key={n}>
                    <dt>{n}</dt>
                    <dd>
                      <ul className={stile.etichette}>
                        {e.map((x) => (
                          <li key={x}>
                            <UnstyledButton
                              aria-label={`${x}, volume ${n}: cambia nome o togli`}
                              onClick={() => modifica(n, x)}
                            >
                              {x}
                              <IconPencil size={14} aria-hidden="true" />
                            </UnstyledButton>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
            </Sezione>
          )}
          {extra.length > 0 && (
            <Sezione titolo="Extra">
              <ul className={`${stile.etichette} ${stile.extra}`}>
                {extra.map((e) => (
                  <li key={e}>
                    <UnstyledButton aria-label={`${e}, extra: cambia nome o togli`} onClick={() => modifica('', e)}>
                      {e}
                      <IconPencil size={14} aria-hidden="true" />
                    </UnstyledButton>
                  </li>
                ))}
              </ul>
            </Sezione>
          )}
        </div>
      )}
    </>
  )
}
