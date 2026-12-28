import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 3210)
const externalBaseUrl = process.env.E2E_BASE_URL
const baseURL = externalBaseUrl ?? `http://127.0.0.1:${port}`

// ใช้ฐานข้อมูลคนละไฟล์กับ dev/prd และสร้างใหม่ทุกครั้งที่รันชุดทดสอบ
const e2eDir = join(tmpdir(), 'pfoboard-e2e')
mkdirSync(e2eDir, { recursive: true })
const databasePath = join(e2eDir, `e2e-${Date.now()}-${process.pid}.db`)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL,
    locale: 'th-TH',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npm run dev -- --host 127.0.0.1 --port ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 180_000,
        env: {
          NUXT_DATABASE_PATH: databasePath,
          NUXT_SEED_DEMO: 'true',
          NUXT_EXPOSE_RESET_LINK: 'true',
          NUXT_EXPOSE_VERIFY_LINK: 'true',
          NUXT_TELEMETRY_DISABLED: '1',
        },
      },
})
