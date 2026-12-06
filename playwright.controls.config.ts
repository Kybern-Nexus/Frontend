import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: [
    'shared-controls.spec.ts',
    'refund-funding.spec.ts',
    'courier-collection.spec.ts',
    'shipping-packing.spec.ts',
  ],
  workers: 1,
  retries: 0,
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  use: {
    baseURL: 'http://127.0.0.1:3017',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined },
  },
  webServer: {
    command: 'npx vite --config vite.controls.config.ts',
    url: 'http://127.0.0.1:3017',
    reuseExistingServer: false,
  },
});
