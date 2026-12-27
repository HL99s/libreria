import { defineConfig } from '@playwright/test'
import principale from './playwright.config.ts'

export default defineConfig({
  ...principale,
  testDir: 'prove-prototipo',
  use: { ...principale.use, baseURL: 'http://localhost:4181' },
  webServer: {
    command: 'npx vite preview --config vite.prototipo.config.ts --port 4181 --strictPort',
    url: 'http://localhost:4181/prototipo.html',
    reuseExistingServer: false,
  },
})
