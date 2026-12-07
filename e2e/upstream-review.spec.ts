import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
let merchant: { email: string };
function fixture(mode: string) {
  return execFileSync(
    resolve(backend, '.venv/bin/python'),
    [
      resolve(backend, 'scripts/browser_verification.py'),
      mode,
      run,
      ...(mode === 'cleanup' ? ['--guest-hashes-stdin'] : []),
    ],
    {
      cwd: backend,
      encoding: 'utf8',
      ...(mode === 'cleanup' ? { input: '[]' } : {}),
    }
  );
}
test.beforeAll(() => {
  merchant = JSON.parse(fixture('seed').trim().split('\n').at(-1)!).merchant;
});
test.afterAll(() => {
  fixture('cleanup');
});

test('merchant editor persists photos and cover, publishes last, and reports failed media edits', async ({
  page,
}) => {
  test.setTimeout(120000);
  const csrf = async () => (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const headers = async () => ({ Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': await csrf() });
  expect(
    (
      await page.request.post('/api/v1/auth/login', {
        headers: await headers(),
        data: { email: merchant.email, password: 'SyntheticBrowserPassword!123' },
      })
    ).status()
  ).toBe(200);
  expect(
    (
      await page.request.post('/api/v1/store/create', {
        headers: await headers(),
        data: { store_name: 'Reviewed merchant store', location: 'Akure' },
      })
    ).status()
  ).toBe(201);
  await page.addInitScript(() => {
    const state = window as typeof window & {
      reviewUploadFields: { version: string | null; command: string | null }[];
    };
    state.reviewUploadFields = [];
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      if (body instanceof FormData && body.has('file'))
        state.reviewUploadFields.push({
          version: body.get('expected_version')?.toString() || null,
          command: body.get('command_id')?.toString() || null,
        });
      return send.call(this, body);
    };
  });
  await page.goto('/add-product');
  await page.getByLabel('Product name *', { exact: true }).fill('Reviewed cotton shirt');
  await page.getByRole('combobox', { name: /^Category/ }).click();
  await page.getByRole('option', { name: 'Fashion & Apparel', exact: true }).click();
  await page.getByRole('combobox', { name: /^Subcategory/ }).click();
  await page.getByRole('option', { name: "Men's Clothing", exact: true }).click();
  await page.getByLabel('Selling Price (₦)', { exact: true }).fill('1000');
  await page.locator('#variant-stock-0').fill('3');
  await page.locator('#private-min').fill('800');
  const png = readFileSync(resolve('e2e/fixtures/product.png'));
  await page.locator('input[type=file]').setInputFiles([
    { name: 'one.png', mimeType: 'image/png', buffer: png },
    { name: 'two.png', mimeType: 'image/png', buffer: png },
  ]);
  await page.getByRole('button', { name: 'Use photo 2 as cover', exact: true }).click();
  const uploadRequests: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && /\/media\/merchant\/products\//.test(request.url()))
      uploadRequests.push(request.postData() || '');
  });
  await page.getByRole('button', { name: 'Publish product →', exact: true }).click();
  await expect(page).toHaveURL(/\/inventory$/);
  const items = (await (await page.request.get('/api/v1/catalog/merchant/products')).json()).items;
  const product = items.find((p: { name: string }) => p.name === 'Reviewed cotton shirt');
  expect(product.state).toBe('published');
  expect(uploadRequests).toHaveLength(2);
  // Chromium does not guarantee file multipart bodies in request.postData().
  // Observe the browser transport's FormData metadata without copying file data.
  const fields = await page.evaluate(
    () =>
      (
        window as typeof window & {
          reviewUploadFields: { version: string | null; command: string | null }[];
        }
      ).reviewUploadFields
  );
  expect(fields).toHaveLength(2);
  expect(
    fields.every(
      (field) => /^\d+$/.test(field.version || '') && /^[0-9a-f-]{36}$/.test(field.command || '')
    )
  ).toBe(true);
  const details = await (
    await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
  ).json();
  expect(details.images).toHaveLength(2);
  expect(details.image_url).toBe(details.images[0].url);
  expect(details.variants[0].on_hand_base).toBe('3');
  const cover = details.images[0].id;
  await page.goto(`/add-product?id=${product.id}`);
  await page.getByRole('button', { name: 'Use photo 2 as cover', exact: true }).click();
  await page.getByRole('button', { name: 'Save published product →', exact: true }).click();
  await expect(page).toHaveURL(/\/inventory$/);
  const reordered = await (
    await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
  ).json();
  expect(reordered.images[0].id).not.toBe(cover);
  await page.goto(`/add-product?id=${product.id}`);
  await page.getByRole('button', { name: 'Remove photo 2', exact: true }).click();
  await page.route(`**/api/v1/media/merchant/products/${product.id}/photos/*?**`, (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Could not remove the selected photo.' }),
        })
      : route.continue()
  );
  await page.getByRole('button', { name: 'Save published product →', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Could not remove the selected photo.' })
  ).toBeVisible();
  expect(
    (await (await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)).json()).state
  ).toBe('draft');
  await expect(
    page.getByRole('link', { name: 'Reload saved product before continuing' })
  ).toBeVisible();
});
