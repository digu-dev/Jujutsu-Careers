import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '/workspace/frontend/tests/e2e',
  fullyParallel: true,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://app:8080',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'container',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
})
