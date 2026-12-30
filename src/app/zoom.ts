/**
 * Nell'app installata le due dita non ingrandiscono. La regola in tema.css su iPhone a volte non basta, per esempio
 * mentre la pagina scorre: qui lo si vieta anche nel viewport e si annulla il gesto, che solo Safari segnala.
 * Nel browser non si tocca nulla.
 */
export function bloccaZoom() {
  if (!matchMedia('(display-mode: standalone)').matches) return
  const viewport = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
  if (viewport) viewport.content += ',maximum-scale=1,user-scalable=no'
  for (const tipo of ['gesturestart', 'gesturechange'])
    document.addEventListener(tipo, (e) => e.preventDefault(), { passive: false })
}
