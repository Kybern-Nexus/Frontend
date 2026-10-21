import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';
process.env.MARTSPLAZA_BROWSER_SEARCH_RUN ??= randomUUID();

// Fixed local target: do not point synthetic tests at a real account/store.
export default defineConfig({
  testDir: './e2e',
  testMatch:
    process.env.MARTSPLAZA_BROWSER_INTEGRATION === '1'
      ? '**/identity.spec.ts'
      : '**/baseline.spec.ts',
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
  webServer: [
    ...(process.env.MARTSPLAZA_BROWSER_INTEGRATION === '1'
      ? [
          {
            command: '../Backend/.venv/bin/python ../Backend/scripts/browser_verification.py serve',
            url: 'http://127.0.0.1:8011/openapi.json',
            reuseExistingServer: false,
            timeout: 60000,
            env: { MARTSPLAZA_BROWSER_SEARCH_RUN: process.env.MARTSPLAZA_BROWSER_SEARCH_RUN },
          },
        ]
      : []),
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3011',
      url: 'http://127.0.0.1:3011/login',
      reuseExistingServer: false,
      timeout: 120_000,
      env: { API_INTERNAL_URL: 'http://127.0.0.1:8011' },
    },
  ],
});
