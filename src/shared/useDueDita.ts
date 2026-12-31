import { useRef, type PointerEvent } from 'react'

const MASSIMO = 4
/** Quanto si può spostare il dito in un tocco, in pixel. */
const FERMO = 8

interface Punto {
  x: number
  y: number
}
const entro = (n: number, limite: number) => Math.min(limite, Math.max(-limite, n))

/**
 * Due dita ingrandiscono una foto, un dito la sposta. Cambia solo la foto e non lo zoom della pagina: chiudendola non
 * ne resta nulla. Per questo funziona anche nell'app installata, dove quello della pagina è bloccato.
 */
export function useDueDita() {
  const foto = useRef<HTMLImageElement>(null)
  /** Spostamento dal centro e ingrandimento. */
  const vista = useRef({ x: 0, y: 0, scala: 1 })
  const dita = useRef(new Map<number, Punto>())
  const inizio = useRef<Punto>({ x: 0, y: 0 })
  /** Il tocco in corso ha già ingrandito o spostato: alzando il dito non deve anche chiudere. */
  const gesto = useRef(false)

  function applica(x: number, y: number, scala: number) {
    const img = foto.current!
    // quanto è grande la foto dentro il suo spazio, che di solito ha un'altra forma
    const intera = Math.min(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight)
    const limite = (naturale: number, spazio: number) => Math.max(0, (naturale * intera * scala - spazio) / 2)
    vista.current = {
      scala,
      x: entro(x, limite(img.naturalWidth, img.offsetWidth)),
      y: entro(y, limite(img.naturalHeight, img.offsetHeight)),
    }
    img.style.transform = `translate(${vista.current.x}px, ${vista.current.y}px) scale(${scala})`
  }

  /** Il punto in mezzo alle dita, dal centro della foto a misura normale, e quanto sono lontane. */
  function misura() {
    const [a, b = a] = dita.current.values()
    const r = foto.current!.getBoundingClientRect()
    const centro = { x: r.x + r.width / 2 - vista.current.x, y: r.y + r.height / 2 - vista.current.y }
    return { x: (a.x + b.x) / 2 - centro.x, y: (a.y + b.y) / 2 - centro.y, lontane: Math.hypot(a.x - b.x, a.y - b.y) }
  }

  const togli = (e: PointerEvent) => void dita.current.delete(e.pointerId)
  return {
    foto,
    /** Un tocco qui chiude la foto? Non se è ingrandita, o se è la fine di un gesto. */
    chiude: () => !gesto.current && vista.current.scala === 1,
    eventi: {
      onPointerDown(e: PointerEvent) {
        if (!dita.current.size) {
          gesto.current = false
          inizio.current = { x: e.clientX, y: e.clientY }
        }
        if (dita.current.size < 2) dita.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (dita.current.size === 2) gesto.current = true
      },
      onPointerMove(e: PointerEvent) {
        if (!dita.current.has(e.pointerId)) return
        const prima = misura()
        dita.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const ora = misura()
        const v = vista.current
        const scala = prima.lontane ? Math.min(MASSIMO, Math.max(1, (v.scala * ora.lontane) / prima.lontane)) : v.scala
        if (scala > 1 && Math.hypot(e.clientX - inizio.current.x, e.clientY - inizio.current.y) > FERMO)
          gesto.current = true
        // ciò che era sotto le dita ci resta
        applica(ora.x - ((prima.x - v.x) * scala) / v.scala, ora.y - ((prima.y - v.y) * scala) / v.scala, scala)
      },
      onPointerUp(e: PointerEvent) {
        togli(e)
        // quasi a misura normale: ci torna, altrimenti un tocco non la chiuderebbe senza che si capisca perché
        if (vista.current.scala < 1.05) applica(0, 0, 1)
      },
      onPointerCancel: togli,
    },
  }
}
