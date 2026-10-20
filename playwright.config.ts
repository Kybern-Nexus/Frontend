import { defineConfig } from '@playwright/test';

// Fixed local target: do not point synthetic tests at a real account/store.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3011',
    trace: 'off',
    screenshot: 'off',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    },
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3011',
    url: 'http://127.0.0.1:3011/login',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_PUBLIC_BASE_URL: 'http://127.0.0.1:3011' },
  },
});
