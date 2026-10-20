import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
function fixture(mode: string) {
  return execFileSync(
    resolve(backend, '.venv/bin/python'),
    [resolve(backend, 'scripts/browser_verification.py'), mode, run],
    { cwd: backend, encoding: 'utf8' }
  );
}
let accounts: Record<'buyer' | 'merchant', { id: string; email: string }>;
test.beforeAll(() => {
  accounts = JSON.parse(fixture('seed').trim().split('\n').at(-1)!);
});
test.afterAll(() => {
  fixture('cleanup');
});

test.beforeEach(async ({ context }) => {
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3011') await route.abort('blockedbyclient');
    else if (url.pathname === '/_next/image')
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jKXcAAAAASUVORK5CYII=',
          'base64'
        ),
      });
    else await route.continue();
  });
});

test('real cookies are HTTP-only, private and revoked by logout', async ({ page, context }) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(accounts.buyer.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const cookies = (await context.cookies()).filter((c) =>
    ['mp_dev_access', 'mp_dev_refresh'].includes(c.name)
  );
  expect(cookies.length).toBe(2);
  expect(cookies.every((c) => c.httpOnly && c.sameSite === 'Lax' && c.path === '/')).toBe(true);
  const visible = await page.evaluate(() => ({
    cookie: document.cookie,
    storage: Object.keys(localStorage),
  }));
  expect(
    visible.cookie.includes('mp_dev_access') || visible.cookie.includes('mp_dev_refresh')
  ).toBe(false);
  expect(
    visible.storage.some((k) => ['access_token', 'refresh_token', 'token', 'jwt'].includes(k))
  ).toBe(false);
  const session = await page.request.get('/api/v1/auth/session');
  expect(session.status()).toBe(200);
  expect(session.headers()['cache-control']).toContain('no-store');
  const text = await session.text();
  expect(cookies.some((c) => text.includes(c.value))).toBe(false);
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const hostile = await page.request.post('/api/v1/auth/logout', {
    headers: { Origin: 'http://hostile.localhost:3011', 'X-CSRF-Token': csrf },
  });
  expect(hostile.status()).toBe(403);
  const logout = await page.request.post('/api/v1/auth/logout', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
  });
  expect(logout.status()).toBe(200);
  expect((await page.request.get('/api/v1/auth/session')).status()).toBe(401);
});

test('expired access refreshes once across two tabs and suspension stops access', async ({
  page,
  context,
}) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(accounts.buyer.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const second = await context.newPage();
  await second.goto('/');
  await expect
    .poll(async () => (await context.cookies()).some((c) => c.name === 'mp_dev_access'))
    .toBe(true);
  await context.clearCookies({ name: 'mp_dev_access' });
  let refreshes = 0;
  context.on('request', (request) => {
    if (request.url().endsWith('/api/v1/auth/refresh')) refreshes += 1;
  });
  // Both page loads bootstrap through the real API client and browser-wide lock.
  await Promise.all([page.reload(), second.reload()]);
  await expect
    .poll(async () => (await page.request.get('/api/v1/auth/session')).status())
    .toBe(200);
  expect(refreshes).toBe(1);
  fixture('suspend');
  expect((await page.request.get('/api/v1/auth/session')).status()).toBe(401);
  await second.close();
});

test('merchant pages require a server-validated session and never render credentials', async ({
  page,
  context,
}) => {
  await page.goto('/seller');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByPlaceholder('Email address').fill(accounts.merchant.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  const html = await page.content();
  const cookies = (await context.cookies()).filter((c) => c.name.startsWith('mp_dev_'));
  expect(cookies.some((c) => html.includes(c.value))).toBe(false);
  const response = await page.request.get('/seller');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).not.toContain('s-maxage');
});

test('sign-in budgets preserve Retry-After through the browser proxy', async ({ request }) => {
  const { csrf_token } = await (await request.get('/api/v1/auth/csrf')).json();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request.post('/api/v1/auth/login', {
      headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf_token },
      data: { email: `absent-${run}@example.com`, password: 'SyntheticWrongPassword!123' },
    });
    expect(response.status()).toBe(attempt < 5 ? 401 : 429);
    if (attempt === 5) expect(Number(response.headers()['retry-after'])).toBeGreaterThan(0);
  }
});
