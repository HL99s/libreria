/** Dopo un errore riporta al campo da correggere: con il modulo scorso in basso non si vedrebbe perché non si salva. */
export function tornaAlCampo(campo: HTMLElement | null) {
  campo?.focus({ preventScroll: true })
  // a parte: se il campo aveva già il fuoco, `focus` non lo riporterebbe in vista
  campo?.scrollIntoView({ block: 'nearest' })
}
