import { useCopertina } from '../servizi/copertine'
import type { Serie } from '../dominio/tipi'
import stile from './Copertina.module.css'

/** Copertina di una serie, o l'iniziale finché manca. */
export function Copertina({ serie }: { serie: Serie }) {
  const src = useCopertina(serie.cop)
  return (
    <span className={stile.copertina} aria-hidden="true">
      {src ? <img src={src} alt="" /> : serie.titolo[0]}
    </span>
  )
}

export function Anteprima({ src }: { src?: string }) {
  return (
    <span id="anteprima" className={`${stile.copertina} ${stile.grande}`}>
      {src ? <img src={src} alt="Copertina" /> : '?'}
    </span>
  )
}
