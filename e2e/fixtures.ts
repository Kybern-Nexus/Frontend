import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ isolatedNetwork: void }>({
  isolatedNetwork: [
    async ({ context }, use) => {
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/v1/auth/csrf') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ csrf_token: 'a'.repeat(64) }),
          });
        } else if (url.pathname.startsWith('/api/')) {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ detail: 'Synthetic unauthorized principal' }),
          });
        } else if (url.origin === 'http://127.0.0.1:3011') {
          await route.continue();
        } else {
          await route.abort('blockedbyclient');
        }
      });
      await use();
    },
    { auto: true },
  ],
});
export { expect };
