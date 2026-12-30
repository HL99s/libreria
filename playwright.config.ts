import { defineConfig, devices } from '@playwright/test'

// Su GitHub il telefono è provato con WebKit, il motore di Safari. Sul PC si usa Chrome già installato
// per entrambi: lì WebKit non parte, perché Windows (Smart App Control) lo blocca.
const ci = !!process.env.CI
const iphone = devices['iPhone 15']

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : 8,
  reporter: ci ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4180', locale: 'it-IT', timezoneId: 'Europe/Rome', trace: 'retain-on-failure' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], channel: ci ? undefined : 'chrome' } },
    {
      name: 'telefono',
      use: ci ? iphone : { ...devices['Pixel 7'], channel: 'chrome', viewport: iphone.viewport },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4180 --strictPort',
    url: 'http://localhost:4180',
    reuseExistingServer: false,
  },
})
