/** L'ultimo tocco arrivato alla pagina. */
let ultimo = { x: 0, y: 0, quando: -Infinity }
let cambiata = false

/**
 * Da chiamare quando una finestra si apre o si chiude: il secondo di due tocchi nello stesso punto arriverebbe a ciò che
 * è comparso sotto il dito, per esempio segnando un altro volume.
 */
export const finestraCambiata = () => void (cambiata = true)

function guarda(e: MouseEvent) {
  const { clientX: x, clientY: y, timeStamp: quando } = e
  // `detail` è 0 per la tastiera e per i clic fatti dal codice
  if (cambiata && e.detail && quando - ultimo.quando < 500 && Math.hypot(x - ultimo.x, y - ultimo.y) < 40) {
    e.preventDefault()
    e.stopImmediatePropagation()
    return
  }
  ultimo = { x, y, quando }
  cambiata = false
}
// su `window` e in cattura: prima di chiunque altro
addEventListener('click', guarda, true)
