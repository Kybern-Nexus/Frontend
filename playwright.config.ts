import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';
process.env.MARTSPLAZA_BROWSER_SEARCH_RUN ??= randomUUID();

// Fixed local target: do not point synthetic tests at a real account/store.
export default defineConfig({
  testDir: './e2e',
  testMatch:
    process.env.MARTSPLAZA_BROWSER_EDITOR_REVIEW === '1'
      ? '**/upstream-review.spec.ts'
      : process.env.MARTSPLAZA_BROWSER_KEYBOARD === '1'
        ? '**/keyboard.spec.ts'
        : process.env.MARTSPLAZA_BROWSER_GUEST_CONVERSATIONS === '1'
          ? '**/guest-conversations.spec.ts'
          : process.env.MARTSPLAZA_BROWSER_WEB === '1'
            ? '**/web-quality.spec.ts'
            : process.env.MARTSPLAZA_BROWSER_SEO === '1'
              ? '**/seo.spec.ts'
              : process.env.MARTSPLAZA_BROWSER_NOTIFICATIONS === '1'
                ? '**/notifications.spec.ts'
                : process.env.MARTSPLAZA_BROWSER_INTEGRATION === '1'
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
            env: {
              MARTSPLAZA_BROWSER_SEARCH_RUN: process.env.MARTSPLAZA_BROWSER_SEARCH_RUN,
              MARTSPLAZA_BROWSER_PUSH_TESTS: process.env.MARTSPLAZA_BROWSER_NOTIFICATIONS ?? '0',
            },
          },
        ]
      : []),
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3011',
      url: 'http://127.0.0.1:3011/login',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        API_INTERNAL_URL: 'http://127.0.0.1:8011',
        SITE_ORIGIN: process.env.SITE_ORIGIN ?? '',
        SITE_INDEXING_ENABLED: process.env.SITE_INDEXING_ENABLED ?? 'false',
      },
    },
  ],
});
