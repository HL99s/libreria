import { useEffect } from 'react'
import { useComputedColorScheme } from '@mantine/core'

/** Gli stessi di --fondo in tema.css. */
const FONDO = { light: '#eceff3', dark: '#121418' }

/** La barra del browser segue il tema scelto nelle impostazioni; index.html conosce solo quello del sistema. */
export function ColoreBarra() {
  const tema = useComputedColorScheme('light', { getInitialValueInEffect: false })
  useEffect(() => {
    for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) m.content = FONDO[tema]
  }, [tema])
  return null
}
