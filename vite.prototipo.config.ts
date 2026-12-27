// Compila solo il prototipo, in una cartella a parte: non entra mai nell'app pubblicata.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sicurezza } from './vite.config.ts'
import { temaMantine } from './vite.tema.ts'

export default defineConfig({
  base: './',
  plugins: [react(), sicurezza(), temaMantine()],
  build: {
    outDir: 'dist-prototipo',
    modulePreload: false,
    assetsInlineLimit: 0,
    rolldownOptions: { input: 'prototipo.html' },
  },
})
