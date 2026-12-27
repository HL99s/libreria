import { convertCssVariables, DEFAULT_THEME, defaultCssVariablesResolver, mergeMantineTheme } from '@mantine/core'
import type { Plugin } from 'vite'
import { tema } from './src/prototipo/tema.ts'

const NOME = 'virtual:tema-mantine.css'

/**
 * Scrive in un file CSS le variabili del tema. Mantine le inserirebbe nella pagina con un <style>,
 * che la Content-Security-Policy della versione pubblicata blocca.
 */
export function temaMantine(): Plugin {
  return {
    name: 'tema-mantine',
    resolveId: (id) => (id === NOME ? '\0' + NOME : undefined),
    load: (id) =>
      id === '\0' + NOME
        ? convertCssVariables(defaultCssVariablesResolver(mergeMantineTheme(DEFAULT_THEME, tema)), ':root')
        : undefined,
  }
}
