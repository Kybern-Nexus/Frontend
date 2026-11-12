import { test, expect } from './fixtures';

test('login form renders without contacting a live provider', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.getByLabel('Email address', { exact: true })).toBeVisible();
});

test('synthetic unauthorized response is not a successful login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill('buyer@example.test');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-invalid-password');
  const response = page.waitForResponse((result) => result.url().includes('/api/v1/auth/login'));
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  expect((await response).status()).toBe(401);
  await expect(
    page
      .getByRole('main')
      .getByRole('alert')
      .filter({ hasText: 'Synthetic unauthorized principal' })
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('access_token'))).toBeNull();
  // Harness-only negative fixture, not proof of backend authorization or D-01.
  await expect(page).toHaveURL(/\/login$/);
});

test('browser clock advances deterministically across an expiry', async ({ page }) => {
  await page.clock.install({ time: new Date('2030-01-01T00:00:00Z') });
  await page.goto('/login');
  const before = await page.evaluate(() => Date.now());
  await page.clock.fastForward(86_400_000);
  const after = await page.evaluate(() => Date.now());
  expect(after - before).toBeGreaterThanOrEqual(86_400_000);
});
