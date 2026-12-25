import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  outputDir: '/tmp/qingdao-island-playwright-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: '/tmp/qingdao-island-playwright-report', open: 'never' }],
  ],
  projects: [
    { name: 'chrome', testIgnore: ['**/ipad.spec.ts', '**/ipad-input.spec.ts'], use: { channel: 'chrome' } },
    {
      name: 'ipad-webkit',
      testMatch: '**/ipad.spec.ts',
      use: { ...devices['iPad Pro 11'], browserName: 'webkit', channel: undefined },
    },
    { name: 'ipad-touch', testMatch: '**/ipad-input.spec.ts', use: { ...devices['iPad Pro 11'], browserName: 'chromium', channel: 'chrome' } },
  ],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173',
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
