import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  timeout: 35000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5187',
    channel: process.env.CHROME_CHANNEL || (existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined)
  },
  webServer: {
    command: 'npm start',
    env: { PORT: '5187', OPENAI_API_KEY: '', OPENAI_BASE_URL: '', FIGMA_TOKEN: '' },
    url: 'http://127.0.0.1:5187/api/config'
  }
})
