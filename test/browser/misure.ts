// Dove stanno le cose sullo schermo.
import { expect, type Locator, type Page } from '@playwright/test'

/** Sotto questa larghezza l'app mette la barra in basso. */
export const telefono = (page: Page) => page.viewportSize()!.width < 800
/** Un iPhone 13 girato, con lo spazio della tacca che nel browser è zero. Dopo un `goto` va ripetuto. */
export async function gira(page: Page) {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.evaluate(() => {
    for (const lato of ['--sinistra', '--destra']) document.documentElement.style.setProperty(lato, '47px')
  })
}
/** Posizione e misure, quando un elemento ha finito di aprirsi. */
export async function misura(l: Locator) {
  await expect(l).toBeVisible()
  let prima = ''
  // aspetta la fine dell'apertura
  await expect(async () => {
    const ora = JSON.stringify(await l.boundingBox())
    const ferma = ora === prima
    prima = ora
    expect(ferma).toBe(true)
  }).toPass()
  return prima
}
