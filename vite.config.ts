import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { temaMantine } from './vite.tema.ts'

// Solo nella versione pubblicata: in sviluppo Vite ha bisogno di script inline e websocket.
const CSP =
  "default-src 'self'; connect-src 'self' https://api.github.com; img-src 'self' blob:; base-uri 'none'; form-action 'none'"

function sicurezza(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    ],
  }
}

// Scrive dist/sw.js con l'elenco dei file e una versione che cambia quando cambia l'app.
function serviceWorker(): Plugin {
  let cartella = ''
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(c) {
      cartella = join(c.root, c.build.outDir)
    },
    closeBundle() {
      const file = readdirSync(cartella, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => relative(cartella, join(f.parentPath, f.name)).replaceAll('\\', '/'))
        .sort()
      const modello = readFileSync('src/sw.js', 'utf8')
      const impronta = createHash('sha256').update(modello)
      for (const f of file) impronta.update(f).update(readFileSync(join(cartella, f)))
      const versione = impronta.digest('hex').slice(0, 10)
      const elenco = file.map((f) => (f === 'index.html' ? './' : f))
      writeFileSync(
        join(cartella, 'sw.js'),
        modello.replace("'__VERSIONE__'", JSON.stringify(versione)).replace("['__FILE__']", JSON.stringify(elenco)),
      )
      console.log('versione', versione)
    },
  }
}

/** Si legge nelle Impostazioni, per capire se un dispositivo è aggiornato. */
function commit() {
  try {
    const [codice, quando] = execFileSync('git', ['log', '-1', '--format=%h %cI'], { encoding: 'utf8' })
      .trim()
      .split(' ')
    return { codice: codice.slice(0, 7), quando }
  } catch {
    return null
  }
}

export default defineConfig({
  base: './',
  define: { __COMMIT__: JSON.stringify(commit()) },
  plugins: [react(), sicurezza(), serviceWorker(), temaMantine()],
  css: { modules: { generateScopedName: '[name]__[local]' } },
  build: { modulePreload: false, assetsInlineLimit: 0 },
})
