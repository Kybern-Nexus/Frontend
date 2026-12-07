import { test, expect, Page, type Cookie } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

// These integration journeys intentionally share one seeded store and ordered setup.
test.describe.configure({ mode: 'serial' });

const run = randomUUID();
const guestHashes = new Set<string>();
// Reuse real authenticated merchant sessions for non-authentication flows
// rather than exceeding the production sign-in budget with fixture logins.
let merchantCookies: Cookie[] = [];
let checkoutBuyerCookies: Cookie[] = [];
let fulfilmentOrder: { id: string; reference: string } | null = null;
const backend = resolve(process.cwd(), '../Backend');
function fixture(mode: string, reference = run) {
  return execFileSync(
    resolve(backend, '.venv/bin/python'),
    [
      resolve(backend, 'scripts/browser_verification.py'),
      mode,
      reference,
      ...(mode === 'cleanup' ? ['--guest-hashes-stdin'] : []),
    ],
    {
      cwd: backend,
      encoding: 'utf8',
      ...(mode === 'cleanup' ? { input: JSON.stringify([...guestHashes]) } : {}),
    }
  );
}
let accounts: Record<
  'buyer' | 'merchant' | 'returning' | 'onboarding' | 'navigation' | 'discovery',
  { id: string; email: string }
>;
// Measured/optioned goods require a deliberate product selection before adding.
async function cartButtonFromFeed(page: Page) {
  const feed = page.getByRole('region', { name: 'Products from stores' });
  await expect(feed.getByRole('article').first()).toBeVisible();
  await expect(feed.getByRole('link', { name: 'Add to cart', exact: true })).toHaveCount(0);
  const choose = feed.getByRole('link', { name: 'Choose options', exact: true }).first();
  if (await choose.isVisible()) {
    await choose.click();
    return page.getByRole('button', { name: 'Add to cart', exact: true });
  }
  return feed.getByRole('button', { name: 'Add to cart', exact: true }).first();
}

async function selectConversation(page: Page, id: string) {
  const data = await (await page.request.get('/api/v1/conversations/' + id)).json();
  await page
    .getByRole('button')
    .filter({ has: page.getByText(data.store_name, { exact: true }) })
    .click();
}
async function showOffers(page: Page) {
  const button = page.getByRole('button', { name: '🤝 View Deal & Offers', exact: true });
  if (!(await page.getByRole('region', { name: 'Offers and deal summaries' }).isVisible()))
    await button.click();
}
async function showChat(page: Page) {
  const button = page.getByRole('button', { name: '💬 Back to Chat', exact: true });
  if (!(await page.getByLabel('Message', { exact: true }).isVisible())) await button.click();
}
async function startNegotiation(page: Page) {
  const button = page.getByRole('button', {
    name: '▼ Negotiate another product from this merchant',
    exact: true,
  });
  const quantity = page.getByRole('spinbutton', { name: 'Quantity:', exact: true });
  await expect(button.or(quantity).first()).toBeVisible();
  if (await button.isVisible()) await button.click();
  await quantity.fill('1');
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === 'POST' &&
      /\/conversations\/[^/]+\/negotiations$/.test(new URL(r.url()).pathname)
  );
  await page.getByRole('button', { name: 'Start Product Negotiation', exact: true }).click();
  const selection = await (await response).json();
  await expect(
    page.getByRole('combobox', { name: 'Negotiation session', exact: true })
  ).toHaveValue(selection.id);
  await showOffers(page);
}
test.beforeAll(() => {
  accounts = JSON.parse(fixture('seed').trim().split('\n').at(-1)!);
});
test.afterAll(() => {
  fixture('cleanup');
});
test.afterEach(async ({ context }) => {
  for (const cookie of await context.cookies())
    if (cookie.name === 'anonymous_session')
      guestHashes.add(createHash('sha256').update(cookie.value).digest('hex'));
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
  await page.getByLabel('Email address', { exact: true }).fill(accounts.buyer.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  const loginResponse = page.waitForResponse(
    (r) =>
      r.request().method() === 'POST' &&
      r.url().endsWith('/api/v1/auth/login') &&
      r.status() !== 403
  );
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  expect((await loginResponse).status()).toBe(200);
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
  await page.getByLabel('Email address', { exact: true }).fill(accounts.buyer.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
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
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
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

test('merchant catalog shares exact bulk stock, protects floors and retries once', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const created = await page.request.post('/api/v1/store/create', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
    data: { store_name: `Synthetic ${run}`, location: 'Synthetic Lagos' },
  });
  expect(created.status()).toBe(201);
  fixture('benefit');
  await page.goto('/add-product');
  await page.getByLabel('Product name *', { exact: true }).fill('Synthetic rice');
  await page.getByRole('combobox', { name: /^Category/ }).click();
  await page.getByRole('option', { name: 'Groceries & Food', exact: true }).click();
  await page.getByRole('combobox', { name: /^Subcategory/ }).click();
  await page.getByRole('option', { name: 'Grains & legumes', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Advanced Settings' }).click();
  await page.getByRole('radio', { name: /Measured goods/ }).check();
  await page.getByRole('combobox', { name: /^Stock is measured in/ }).click();
  await page.getByRole('option', { name: 'kg (Kilogram)', exact: true }).click();
  await page.getByLabel('Minimum buyer quantity', { exact: true }).fill('0.5');
  await page.getByLabel('Customers can order in steps of', { exact: true }).fill('0.5');
  await page.locator('#variant-sku-0').fill('Premium white');
  await page.getByLabel('Selling Price (₦)', { exact: true }).fill('1000');
  await page.locator('#variant-stock-0').fill('10');
  await page.locator('#private-min').fill('800');
  await page.getByRole('button', { name: 'Save as draft', exact: true }).click();
  await expect(page).toHaveURL(/\/add-product\?id=/);
  await expect(page.getByRole('heading', { name: 'Synthetic rice', exact: true })).toBeVisible();
  await expect(page.locator('strong').filter({ hasText: '10 kg' })).toBeVisible();
  await page.getByRole('button', { name: 'Publish product', exact: true }).click();
  await expect(page.getByText('published', { exact: true })).toBeVisible();
  const benefit = await page.request.get('/api/v1/commerce/merchant-benefits');
  expect(benefit.ok()).toBe(true);
  expect((await benefit.json()).status).toBe('waiver_active');
  const items = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = items.find((p: { name: string }) => p.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  expect(JSON.stringify(product)).not.toContain('private_minimum');
  const variant = product.variants[0];
  const unit = variant.units[0];
  const path = `/api/v1/catalog/products/${product.id}/quote?variant_id=${variant.id}&unit_id=${unit.id}`;
  const quote = await page.request.get(path + '&quantity=3.5');
  expect(quote.status()).toBe(200);
  expect((await quote.json()).total_minor).toBe(350000);
  await page.getByLabel('Change type', { exact: true }).selectOption('external_sale');
  await page.getByLabel('Quantity', { exact: true }).fill('3.5');
  await page.getByLabel('Reason / reference', { exact: true }).fill('External synthetic sale');
  await page.getByRole('button', { name: 'Record change', exact: true }).click();
  await expect(page.locator('strong').filter({ hasText: '6.5 kg' })).toBeVisible();
  expect((await page.request.get(path + '&quantity=7')).status()).toBe(409);
  const commandIds: string[] = [];
  let loseResponse = true;
  await page.route('**/api/v1/catalog/merchant/variants/*/movements', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    commandIds.push(route.request().postDataJSON().command_id);
    if (loseResponse) {
      loseResponse = false;
      const committed = await route.fetch();
      expect(committed.status()).toBe(201);
      await route.abort('failed');
    } else await route.continue();
  });
  await page.getByLabel('Quantity', { exact: true }).fill('0.5');
  await page.getByLabel('Reason / reference', { exact: true }).fill('Lost acknowledgement probe');
  await page.getByRole('button', { name: 'Record change', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Could not confirm' })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh inventory', exact: true }).click();
  await expect(page.locator('strong').filter({ hasText: '6 kg' })).toBeVisible();
  await page.getByRole('button', { name: 'Record change', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible();
  await expect(page.locator('strong').filter({ hasText: '6 kg' })).toBeVisible();
  expect(commandIds).toHaveLength(2);
  expect(commandIds[0]).toBe(commandIds[1]);
  await page
    .getByLabel(/^Product photo \(JPEG/)
    .setInputFiles(resolve(process.cwd(), 'e2e/fixtures/product.png'));
  await page.getByRole('button', { name: 'Upload photo', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Synthetic rice', exact: true })).toBeVisible();
  const uploaded = await (await page.request.get(`/api/v1/catalog/products/${product.id}`)).json();
  const imagePath = new URL(uploaded.image_url).pathname;
  const imageResponse = await page.request.get(imagePath);
  expect(imageResponse.status()).toBe(200);
  expect(imageResponse.headers()['cache-control']).toBe('public, max-age=300');
  expect(imageResponse.headers()['set-cookie']).toBeUndefined();
  await page.unroute('**/api/v1/catalog/merchant/variants/*/movements');
  await page.goto('/inventory');
  await page.getByRole('button', { name: 'Record stock movement', exact: true }).click();
  const movement = page.getByRole('dialog', { name: 'Record stock movement', exact: true });
  await movement.getByLabel('Movement type', { exact: true }).selectOption('restock');
  await movement.getByLabel('Quantity in kg', { exact: true }).fill('0.5');
  await movement.getByLabel('Reason', { exact: true }).fill('Synthetic inventory retry probe');
  const stockCommands: object[] = [];
  let uncertainStock = true;
  await page.route('**/api/v1/catalog/merchant/variants/*/movements', async (route) => {
    stockCommands.push(route.request().postDataJSON());
    if (uncertainStock) {
      uncertainStock = false;
      expect((await route.fetch()).status()).toBe(201);
      await route.abort('failed');
    } else await route.continue();
  });
  await movement.getByRole('button', { name: 'Record movement', exact: true }).click();
  await expect(movement.getByRole('alert')).toContainText('not confirmed');
  await expect(movement.getByLabel('Quantity in kg', { exact: true })).toBeDisabled();
  await movement.getByRole('button', { name: 'Retry same movement', exact: true }).click();
  await expect(movement).toHaveCount(0);
  expect(stockCommands).toHaveLength(2);
  expect(stockCommands[0]).toEqual(stockCommands[1]);
  const stockAfter = await (
    await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
  ).json();
  expect(
    stockAfter.variants.find((item: { id: string }) => item.id === variant.id).on_hand_base
  ).toBe('6.5');
  await page.goto('/seller');
  await expect(
    page.getByRole('heading', { name: 'Fulfilment deadlines', exact: true })
  ).toBeVisible();
  const health = await (await page.request.get('/api/v1/merchant/workspace/catalog')).json();
  await expect(page.getByRole('link').filter({ hasText: 'Published products' })).toContainText(
    String(health.published)
  );
  const report = await (await page.request.get('/api/v1/merchant/workspace/operations')).json();
  expect(report.total_minor).toBe('0');
  await expect(page.getByRole('region', { name: 'Marts activity' })).toContainText(
    'No pending seller reviews.'
  );
  await page.getByLabel('Select reporting period').selectOption('30');
  await expect(page.getByText('By paid goods value · selected 30-day period')).toBeVisible();
  await page.getByRole('button', { name: 'Manage availability', exact: true }).click();
  const availability = page.getByRole('dialog', { name: 'Your availability, clearly set' });
  await availability.getByLabel('Merchant availability').selectOption('away');
  await availability.getByRole('button', { name: 'Save availability', exact: true }).click();
  await expect(availability).toHaveCount(0);
  expect(
    (await (await page.request.get('/api/v1/store/store')).json()).data.merchant_presence
  ).toBe('away');
  await page.route('**/api/v1/merchant/workspace/operations*', (route) => route.abort('failed'));
  await page.reload();
  await expect(page.getByRole('region', { name: 'Fulfilment deadlines' })).toContainText(
    'Deadlines are unavailable.'
  );
  await expect(page.getByRole('region', { name: 'Marts activity' })).toContainText(
    'Marts activity is unavailable.'
  );
  await page.unroute('**/api/v1/merchant/workspace/operations*');
  fixture('project');
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill('Synthetic rice');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Synthetic rice', exact: true })).toBeVisible();
  await page.goto('/messages');
  await page.getByRole('button', { name: '+ New Chat', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Find a store by name' })
    .fill('No matching synthetic store');
  await expect(page.getByRole('status').filter({ hasText: 'No matching stores.' })).toBeVisible();
});

test('store conversation survives separate negotiations and seller confirmation stays scoped', async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  const sellerContext = await browser.newContext();
  await sellerContext.route('**/*', (route) =>
    new URL(route.request().url()).origin === 'http://127.0.0.1:3011'
      ? route.continue()
      : route.abort('blockedbyclient')
  );
  const seller = await sellerContext.newPage();
  try {
    await seller.goto('/login');
    await seller.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
    await seller.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await seller.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(seller).toHaveURL('http://127.0.0.1:3011/seller');
    const ownProducts = (
      await (await seller.request.get('/api/v1/catalog/merchant/products')).json()
    ).items;
    const ownProduct = ownProducts.find((item: { name: string }) => item.name === 'Synthetic rice');
    expect(ownProduct).toBeTruthy();
    await page.goto('/login');
    await page.getByLabel('Email address', { exact: true }).fill(accounts.returning.email);
    await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL('http://127.0.0.1:3011/');
    const product = await (
      await page.request.get('/api/v1/catalog/products/' + ownProduct.id)
    ).json();
    expect(product).toBeTruthy();
    await page.goto('/messages');
    await page.getByRole('button', { name: '+ New Chat', exact: true }).click();
    await page.getByRole('textbox', { name: 'Find a store by name' }).fill(product.store.name);
    await page.getByRole('combobox', { name: 'Store', exact: true }).selectOption(product.store.id);
    await page.getByRole('button', { name: 'Start Conversation with Store', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: product.store.name, exact: true })
    ).toBeVisible();
    await startNegotiation(page);
    await expect(
      page.getByRole('heading', { name: 'Negotiation control', exact: true })
    ).toBeVisible();
    await showChat(page);
    await page.getByLabel('Message', { exact: true }).fill('Can I buy this size again next time?');
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(
      page.getByText('Can I buy this size again next time?', { exact: true })
    ).toBeVisible();
    await showOffers(page);
    await page.getByRole('checkbox', { name: 'I agree to wait', exact: false }).check();
    await page.getByRole('button', { name: 'Request seller review', exact: true }).click();
    await expect(page.getByText('Seller review: pending', { exact: true })).toBeVisible();
    const thread = (await (await page.request.get('/api/v1/conversations')).json()).items.find(
      (item: { store_id: string }) => item.store_id === product.store.id
    );
    expect(thread).toBeTruthy();
    await expect(page.locator('main')).not.toContainText(thread.id);
    await expect(page.locator('main')).not.toContainText(product.store.id);
    await expect(page.locator('main')).not.toContainText(ownProduct.id);
    await expect(page.locator('main')).not.toContainText('Message reference:');
    const detail = await (await page.request.get('/api/v1/conversations/' + thread.id)).json();
    const first = detail.negotiations[0];
    const sellerThreads = (await (await seller.request.get('/api/v1/conversations')).json()).items;
    expect(sellerThreads.some((item: { id: string }) => item.id === thread.id)).toBe(true);
    await seller.goto('/messages');
    await selectConversation(seller, thread.id);
    await showOffers(seller);
    await seller
      .getByRole('combobox', { name: 'Negotiation session', exact: true })
      .selectOption(first.id);
    await seller.getByLabel('Total for this quantity (₦)', { exact: true }).fill('700');
    await seller
      .getByLabel('Conditions', { exact: true })
      .fill('Only this buyer and selected quantity');
    await seller
      .getByRole('checkbox', { name: 'I approve these exact terms', exact: false })
      .check();
    await seller.getByRole('button', { name: 'Confirm scoped approval', exact: true }).click();
    await expect(seller.getByText('Seller review: approved', { exact: true })).toBeVisible();
    const sellerOffers = seller.getByRole('region', { name: 'Offers and deal summaries' });
    await sellerOffers
      .getByRole('checkbox', { name: 'I confirm these conditions are satisfied', exact: false })
      .check();
    await sellerOffers
      .getByRole('button', { name: 'Confirm terms and issue seller offer', exact: true })
      .click();
    await expect(sellerOffers.getByRole('status')).toHaveText('Seller offer issued for 24 hours.');
    await seller.getByRole('button', { name: 'Keep manual control', exact: true }).click();
    await expect(
      seller.getByText('Merchant in control · Marts paused', { exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Refresh conversation', exact: true }).click();
    await expect(page.getByText('Seller review: approved', { exact: true })).toBeVisible();
    const buyerOffers = page.getByRole('region', { name: 'Offers and deal summaries' });
    await buyerOffers.getByRole('button', { name: 'Review deal summary', exact: true }).click();
    const sellerSummary = buyerOffers.getByRole('form', { name: 'Deal summary' });
    await expect(sellerSummary.getByText(/₦700.00/)).toBeVisible();
    await expect(
      sellerSummary.getByText('Conditions: Only this buyer and selected quantity', { exact: true })
    ).toBeVisible();
    await sellerSummary.getByRole('button', { name: 'Cancel summary', exact: true }).click();
    const result = await (await page.request.get('/api/v1/conversations/' + thread.id)).json();
    expect(result.negotiations[0].reviews[0].reserves_stock).toBe(false);
    expect(result.negotiations[0].reviews[0].creates_agreement).toBe(false);
    await page.getByRole('button', { name: 'Close negotiation', exact: true }).click();
    await showChat(page);
    await expect(page.getByText('This negotiation is closed.', { exact: false })).toBeVisible();
    await page.getByLabel('Message', { exact: true }).fill('Buyer after closed deal');
    const followupCommands: unknown[] = [];
    await page.route(`**/api/v1/conversations/${thread.id}/messages`, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      followupCommands.push(route.request().postDataJSON());
      if (followupCommands.length === 1) {
        const committed = await route.fetch();
        expect(committed.status()).toBe(201);
        await route.abort('failed');
      } else await route.continue();
    });
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(
      page.getByRole('status').filter({ hasText: 'Could not confirm the change' })
    ).toBeVisible();
    await expect(page.getByLabel('Message', { exact: true })).toBeDisabled();
    const buyerFollowup = page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/conversations/${thread.id}/messages`)
    );
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    expect((await buyerFollowup).status()).toBe(201);
    expect(followupCommands).toHaveLength(2);
    expect(followupCommands[1]).toEqual(followupCommands[0]);
    await page.unroute(`**/api/v1/conversations/${thread.id}/messages`);
    const buyerHistory = await (
      await page.request.get(`/api/v1/conversations/${thread.id}`)
    ).json();
    expect(
      buyerHistory.messages.filter((m: { text: string }) => m.text === 'Buyer after closed deal')
    ).toHaveLength(1);
    expect(
      buyerHistory.messages.find((m: { text: string }) => m.text === 'Buyer after closed deal')
        .negotiation_id
    ).toBeNull();
    await startNegotiation(page);
    await expect
      .poll(
        async () =>
          (await (await page.request.get('/api/v1/conversations/' + thread.id)).json()).negotiations
            .length
      )
      .toBe(2);
    const final = await (await page.request.get('/api/v1/conversations/' + thread.id)).json();
    expect(final.negotiations).toHaveLength(2);
    expect(
      final.negotiations.some(
        (n: { id: string; state: string }) => n.id === first.id && n.state === 'closed'
      )
    ).toBe(true);
    await showChat(page);
    await expect(
      page.getByText('Can I buy this size again next time?', { exact: true })
    ).toBeVisible();
    const privateCatalog = await (
      await seller.request.get('/api/v1/catalog/merchant/products')
    ).json();
    expect(
      privateCatalog.items.find((p: { id: string }) => p.id === product.id).private_minimum_minor
    ).toBe(80000);
    await seller.goto('/selling-preferences');
    const prioritiesBefore = (
      await (await seller.request.get('/api/v1/conversations/policies')).json()
    ).rules.priorities as string[];
    await seller.getByRole('checkbox', { name: 'Reward loyalty', exact: true }).check();
    await seller.getByRole('button', { name: 'Save preferences', exact: true }).click();
    await expect(seller.getByRole('status')).toContainText('Preferences saved.');
    const prioritiesAfter = (
      await (await seller.request.get('/api/v1/conversations/policies')).json()
    ).rules.priorities as string[];
    expect([...prioritiesAfter].sort()).toEqual(
      [...new Set([...prioritiesBefore, 'loyalty'])].sort()
    );
    await seller.goto('/seller/conversations');
    await seller.getByRole('button').filter({ hasText: detail.buyer_name }).first().click();
    await seller
      .getByRole('combobox', { name: 'Product negotiation', exact: true })
      .selectOption(first.id);
    await seller.getByLabel('Message', { exact: true }).fill('Seller after closed deal');
    const sellerFollowup = seller.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/conversations/${thread.id}/messages`)
    );
    await seller.getByRole('button', { name: 'Send message', exact: true }).click();
    expect((await sellerFollowup).status()).toBe(201);
    const sellerHistory = await (
      await seller.request.get(`/api/v1/conversations/${thread.id}`)
    ).json();
    expect(
      sellerHistory.messages.find((m: { text: string }) => m.text === 'Seller after closed deal')
        .negotiation_id
    ).toBeNull();
    expect(sellerHistory.negotiations.find((n: { id: string }) => n.id === first.id).state).toBe(
      'closed'
    );
    await seller
      .getByRole('link', { name: 'Review offers and seller requests →', exact: true })
      .click();
    await expect(seller).toHaveURL(
      new RegExp(`/messages\\?conversation_id=${thread.id}&negotiation_id=${first.id}`)
    );
    await expect(
      seller.getByRole('heading', { name: product.store.name, exact: true })
    ).toBeVisible();
  } finally {
    await sellerContext.close();
  }
});

test('new registration and password reset both permit real browser sign-in', async ({ page }) => {
  test.setTimeout(60000);
  const email = `browser-registration-${run}@example.com`;
  const password = 'FreshBrowserPassword!123';
  const replacement = 'ChangedBrowserPassword!456';
  await page.goto('/sign-up');
  await page.getByLabel('First name', { exact: true }).fill('Synthetic');
  await page.getByLabel('Last name', { exact: true }).fill('Registration');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.locator('#password').fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.locator('input[name=consent]').check();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email(?:\?.*)?$/);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email(?:\?.*)?$/);
  await expect(page.getByLabel('Email address', { exact: true })).toHaveValue(email);
  await page.getByRole('button', { name: 'Resend verification email', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Verification link sent' })
  ).toBeVisible();
  const verification = JSON.parse(fixture('mail').trim().split('\n').at(-1)!);
  expect(verification.purpose).toBe('verify');
  await page.goto('/verify-successful?token=' + encodeURIComponent(verification.token));
  await expect(page).toHaveURL(/\/login$/);
  async function signIn(secret: string) {
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(secret);
    const result = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/v1/auth/login') &&
        r.request().method() === 'POST' &&
        r.status() !== 403
    );
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    expect((await result).status()).toBe(200);
    await expect
      .poll(async () => (await page.request.get('/api/v1/auth/session')).status())
      .toBe(200);
  }
  await signIn(password);
  await page.goto('/user-type');
  await page.getByRole('radio', { name: /buy/i }).check();
  await page.getByRole('button', { name: 'Save role & continue', exact: false }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/user-type');
  await page.getByRole('radio', { name: /sell/i }).check();
  await page.getByRole('button', { name: 'Save role & continue', exact: false }).click();
  await expect(page).toHaveURL(/\/seller$/);
  expect((await (await page.request.get('/api/v1/auth/session')).json()).user_data.role).toBe(
    'MERCHANT'
  );
  await page.goto('/forgot-password');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Send reset instructions', exact: true }).click();
  await expect(page).toHaveURL(/\/check-email$/);
  await expect(page.getByRole('heading', { name: 'Check your inbox.' })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  const reset = JSON.parse(fixture('mail').trim().split('\n').at(-1)!);
  expect(reset.purpose).toBe('reset');
  await page.goto('/reset-password?token=' + encodeURIComponent(reset.token));
  await page.getByLabel('New password', { exact: true }).fill(replacement);
  await page.getByLabel('Confirm password', { exact: true }).fill(replacement);
  await page.getByRole('button', { name: 'Save new password', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(replacement);
});

test('an invalid verification link never displays verification success', async ({ page }) => {
  await page.goto('/verify-successful?token=invalid-synthetic-token');
  await expect(page.getByRole('heading', { name: 'Verification failed' })).toBeVisible();
  await expect(page.getByText('Email verified successfully', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Request a new link' })).toBeVisible();
  await expect(page).toHaveURL(/\/verify-successful\?/);
});

test('merchant creates a store with manual location and a managed logo', async ({ page }) => {
  test.setTimeout(60000);
  await page.route('**/api/locations*', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ names: [] }),
    })
  );
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.onboarding.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  await page.goto('/create-store');
  await page.getByRole('textbox', { name: 'Store name', exact: false }).fill(`Onboarding ${run}`);
  await page
    .getByRole('textbox', { name: 'About your store', exact: false })
    .fill('Synthetic owner-managed store');
  await page
    .getByRole('textbox', { name: 'Store location / address', exact: false })
    .fill('12 Synthetic Road, Ikeja, Lagos, Lagos');
  await expect(page.getByRole('button', { name: 'Ready', exact: false })).toBeDisabled();
  await page.getByRole('button', { name: 'Save & continue', exact: false }).click();
  await page.getByRole('button', { name: 'Save & continue', exact: false }).click();
  await page.route('**/api/v1/store/create', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Synthetic store service unavailable' } })
  );
  await page.getByRole('button', { name: 'Create store', exact: false }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Synthetic store service unavailable' })
  ).toBeVisible();
  expect((await page.request.get('/api/v1/store/store')).status()).toBe(404);
  await page.unroute('**/api/v1/store/create');
  await page.getByRole('button', { name: 'Create store', exact: false }).click();
  await expect(page.getByRole('heading', { name: /store is ready/i })).toBeVisible();
  const logoUpload = page.waitForResponse(
    (r) => r.url().endsWith('/media/merchant/store-logo') && r.request().method() === 'POST'
  );
  await page
    .getByLabel('Upload store logo', { exact: true })
    .setInputFiles('e2e/fixtures/product.png');
  expect((await logoUpload).status()).toBe(201);
  await page.reload();
  await expect(page.getByRole('heading', { name: /store is ready/i })).toBeVisible();
  const store = (await (await page.request.get('/api/v1/store/store')).json()).data;
  expect(store.store_name).toBe(`Onboarding ${run}`);
  expect(store.location).toBe('12 Synthetic Road, Ikeja, Lagos, Lagos');
  expect(store.logo_url).toContain('/api/v1/media/public/');
  const logo = new URL(store.logo_url, 'http://127.0.0.1:3011');
  const image = await page.request.get(logo.pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/webp');
  expect(await (await page.request.get('/api/config')).json()).not.toHaveProperty('placesApiKey');
  await page.goto('/seller');
  await page.getByRole('link', { name: 'Products & stock', exact: true }).click();
  await expect(page).toHaveURL(/\/inventory$/);
});

test('merchant configures and clears a product quantity threshold by name', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/seller');
  await page.goto('/inventory');
  await page
    .getByRole('link', { name: 'Selling preferences for Synthetic rice', exact: true })
    .click();
  await expect(
    page.getByText('Overrides for Synthetic rice. Other items use store defaults.', { exact: true })
  ).toBeVisible();
  await page.getByRole('checkbox', { name: 'Encourage larger orders', exact: true }).check();
  await page
    .getByRole('spinbutton', { name: 'Large-order threshold (kg)', exact: false })
    .fill('1.000001');
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Preferences saved.');
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Large-order threshold (kg)', exact: false })
  ).toHaveValue('1.000001');
  await page.getByRole('spinbutton', { name: 'Large-order threshold (kg)', exact: false }).fill('');
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Preferences saved.');
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Large-order threshold (kg)', exact: false })
  ).toHaveValue('');
});

test('buyer explicitly confirms a named price summary and agreement holds no stock', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.returning.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const threads = (await (await page.request.get('/api/v1/conversations')).json()).items;
  expect(threads.length).toBeGreaterThan(0);
  await page.goto('/messages');
  await selectConversation(page, threads[0].id);
  await startNegotiation(page);
  const region = page.getByRole('region', { name: 'Offers and deal summaries' });
  await region.getByRole('button', { name: 'Request price offer', exact: true }).click();
  await expect(region.getByRole('status')).toHaveText(
    'Offer ready. Review the terms before accepting.'
  );
  await region.getByRole('button', { name: 'Review deal summary', exact: true }).click();
  const summary = region.getByRole('form', { name: 'Deal summary' });
  await expect(summary.getByText(/Synthetic rice/)).toBeVisible();
  await expect(
    summary.getByText('Delivery or pickup and any charges must be confirmed before payment.')
  ).toBeVisible();
  const detail = await (await page.request.get('/api/v1/conversations/' + threads[0].id)).json();
  const selection = detail.negotiations.find(
    (n: { state: string; product_name: string }) =>
      n.state === 'open' && n.product_name === 'Synthetic rice'
  );
  const before = await (
    await page.request.get(`/api/v1/conversations/negotiations/${selection.id}/offers`)
  ).json();
  expect(before.agreement).toBeNull();
  await expect(region).not.toContainText(before.items[0].id);
  await summary.getByRole('checkbox', { name: 'I accept the product', exact: false }).check();
  await summary.getByRole('checkbox', { name: 'I understand delivery', exact: false }).check();
  await summary.getByRole('button', { name: 'Accept price agreement', exact: true }).click();
  await expect(
    region.getByRole('heading', { name: 'Price agreement · accepted', exact: true })
  ).toBeVisible();
  const after = await (
    await page.request.get(`/api/v1/conversations/negotiations/${selection.id}/offers`)
  ).json();
  expect(after.agreement.stock_secured).toBe(false);
  expect(after.agreement.creates_order).toBe(false);
  expect(after.agreement.terms.delivery_status).toBe('unresolved');
});

test('seller can directly offer a scoped price without a buyer review request', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.returning.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const thread = (await (await page.request.get('/api/v1/conversations')).json()).items[0];
  await page.goto('/messages');
  await selectConversation(page, thread.id);
  await startNegotiation(page);
  await expect(
    page
      .getByRole('region', { name: 'Offers and deal summaries' })
      .getByRole('button', { name: 'Request price offer', exact: true })
  ).toBeVisible();
  const selected = await page
    .getByRole('combobox', { name: 'Negotiation session', exact: true })
    .inputValue();
  const detail = await (await page.request.get(`/api/v1/conversations/${thread.id}`)).json();
  const selection = detail.negotiations.find((n: { id: string }) => n.id === selected);
  expect(selection.state).toBe('open');
  const sellerContext = await browser.newContext();
  await sellerContext.route('**/*', (route) =>
    new URL(route.request().url()).origin === 'http://127.0.0.1:3011'
      ? route.continue()
      : route.abort('blockedbyclient')
  );
  const seller = await sellerContext.newPage();
  try {
    await seller.goto('/login');
    await seller.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
    await seller.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await seller.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(seller).toHaveURL('http://127.0.0.1:3011/seller');
    await seller.goto('/messages');
    await selectConversation(seller, thread.id);
    await showOffers(seller);
    await seller
      .getByRole('combobox', { name: 'Negotiation session', exact: true })
      .selectOption(selection.id);
    const region = seller.getByRole('region', { name: 'Offers and deal summaries' });
    await region.getByLabel('Seller price (₦)', { exact: true }).fill('750');
    await region
      .getByLabel('Offer conditions', { exact: true })
      .fill('This selected quantity only');
    await region
      .getByRole('checkbox', { name: 'I authorize this exact price', exact: false })
      .check();
    await region.getByRole('button', { name: 'Issue seller offer', exact: true }).click();
    await expect(region.getByRole('status')).toHaveText('Seller offer issued for 24 hours.');
    await page.getByRole('button', { name: 'Refresh conversation', exact: true }).click();
    const buyerRegion = page.getByRole('region', { name: 'Offers and deal summaries' });
    await buyerRegion.getByRole('button', { name: 'Review deal summary', exact: true }).click();
    const summary = buyerRegion.getByRole('form', { name: 'Deal summary' });
    await expect(summary.getByText(/₦750.00/)).toBeVisible();
    await summary.getByRole('checkbox', { name: 'I accept the product', exact: false }).check();
    await summary.getByRole('checkbox', { name: 'I understand delivery', exact: false }).check();
    await summary.getByRole('button', { name: 'Accept price agreement', exact: true }).click();
    await expect(
      buyerRegion.getByRole('heading', { name: 'Price agreement · accepted', exact: true })
    ).toBeVisible();
    const final = await (await page.request.get(`/api/v1/conversations/${thread.id}`)).json();
    expect(
      final.negotiations.find((n: { id: string }) => n.id === selection.id).reviews
    ).toHaveLength(0);
    const products = (await (await seller.request.get('/api/v1/catalog/merchant/products')).json())
      .items;
    expect(
      products.find((p: { id: string }) => p.id === selection.product_id).private_minimum_minor
    ).toBe(80000);
  } finally {
    await sellerContext.close();
  }
});

test('Marts replies have clear attribution, clarify okay and require explicit deal acceptance', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.returning.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const threads = (await (await page.request.get('/api/v1/conversations')).json()).items;
  await page.goto('/messages');
  await selectConversation(page, threads[0].id);
  await startNegotiation(page);
  const offers = page.getByRole('region', { name: 'Offers and deal summaries' });
  await expect(offers).toBeVisible();
  const messages = page.locator('[aria-label="Conversation messages"]');
  async function say(text: string) {
    await showChat(page);
    await page.getByLabel('Message', { exact: true }).fill(text);
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect
      .poll(async () => {
        const detail = await (
          await page.request.get('/api/v1/conversations/' + threads[0].id)
        ).json();
        return detail.messages.some((m: { text: string }) => m.text === text);
      })
      .toBe(true);
    expect(JSON.parse(fixture('dialogue').trim().split('\n').at(-1)!).live_model_calls).toBe(0);
    await page.getByRole('button', { name: 'Refresh conversation', exact: true }).click();
  }
  await say('Can I have a price?');
  await expect(messages.getByText('Marts · automated', { exact: true })).toHaveCount(1);
  await expect(messages).toContainText('Stock is not held by this conversation.');
  await say('Okay');
  await expect(messages).toContainText('Would you like to take the current offer?');
  await expect(
    messages.getByRole('button', { name: 'Review deal summary', exact: true })
  ).toHaveCount(0);
  await say("I'll take the deal");
  await messages.getByRole('button', { name: 'Review deal summary', exact: true }).click();
  const summary = page.getByRole('dialog', { name: 'Review your deal', exact: true });
  await expect(summary).toBeVisible();
  await expect(summary).toContainText(
    'Acceptance does not reserve stock. Payment secures stock under the default policy.'
  );
  await expect(
    summary.getByRole('checkbox', { name: 'I have reviewed this summary', exact: false })
  ).not.toBeChecked();
  const selectionId = await page
    .getByRole('combobox', { name: 'Negotiation session', exact: true })
    .inputValue();
  const state = await (
    await page.request.get(`/api/v1/conversations/negotiations/${selectionId}/offers`)
  ).json();
  expect(state.agreement).toBeNull();
  await expect(page.locator('main')).not.toContainText(selectionId);
  await summary.getByRole('button', { name: 'Keep chatting', exact: true }).click();
  await say('simulate unavailable');
  await expect(messages).toContainText('I couldn’t work through that message right now.');
  await messages.getByRole('button', { name: 'Review deal summary', exact: true }).click();
  await expect(summary).toBeVisible();
  let acceptCalls = 0;
  let cartCalls = 0;
  await page.route('**/api/v1/conversations/offers/*/accept', (route) => {
    acceptCalls += 1;
    return route.continue();
  });
  await page.route('**/api/v1/commerce/cart/agreements/*', (route) => {
    cartCalls += 1;
    return cartCalls === 1
      ? route.fulfill({ status: 503, json: { detail: 'Synthetic cart outage' } })
      : route.continue();
  });
  await summary
    .getByRole('checkbox', { name: 'I have reviewed this summary', exact: false })
    .check();
  await summary.getByRole('button', { name: 'Accept deal & add to bag', exact: true }).click();
  await expect(summary.getByRole('alert')).toContainText('The deal was accepted');
  await summary.getByRole('button', { name: 'Retry add to bag', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/cart');
  expect(acceptCalls).toBe(1);
  expect(cartCalls).toBe(2);
});

test('homepage offers stay with the selected product and stop if negotiation creation fails', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.returning.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const items = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = items.find(
    (item: { negotiable: boolean; variants: { available: boolean }[] }) =>
      item.negotiable && item.variants.some((v) => v.available)
  );
  expect(product).toBeTruthy();
  const variant = product.variants.find(
    (item: { available: boolean; units: unknown[] }) => item.available && item.units.length
  );
  const unit = variant.units[0];
  await page.route('**/api/v1/discovery/products?**', (route) =>
    route.fulfill({ json: { items: [{ ...product, image_url: null }] } })
  );
  let postedMessages = 0;
  let selection: Record<string, string> | undefined;
  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      /\/conversations\/[^/]+\/messages$/.test(new URL(request.url()).pathname)
    )
      postedMessages += 1;
  });
  await page.route('**/api/v1/conversations/*/negotiations', (route) => {
    selection = route.request().postDataJSON();
    return route.fulfill({ status: 409, json: { detail: 'Synthetic unavailable selection' } });
  });
  await page.goto('/');
  const feed = page.getByRole('region', { name: 'Products from stores' });
  await expect(feed.getByRole('img', { name: `${product.name} — photo 1` })).toBeVisible();
  await feed.getByRole('button', { name: `Talk price for ${product.name}`, exact: true }).click();
  await page.getByPlaceholder('e.g 10,000').fill('500');
  await page.getByRole('button', { name: 'Submit Offer', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Could not confirm your offer' })
  ).toBeVisible();
  expect(selection).toMatchObject({
    product_id: product.id,
    variant_id: variant.id,
    unit_id: unit.id,
    quantity: unit.minimum_quantity,
  });
  expect(postedMessages).toBe(0);
});

test('a conversation deep link does not prevent switching to another store', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.navigation.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const firstStore = (await (await page.request.get('/api/v1/catalog/products')).json()).items[0]
    .store;
  const other = (
    await (
      await page.request.get('/api/v1/catalog/stores?q=' + encodeURIComponent('Onboarding ' + run))
    ).json()
  ).items[0];
  expect(other).toBeTruthy();
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const firstResponse = await page.request.post('/api/v1/conversations', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
    data: { store_id: firstStore.id },
  });
  expect(firstResponse.ok()).toBe(true);
  const first = await firstResponse.json();
  const response = await page.request.post('/api/v1/conversations', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
    data: { store_id: other.id },
  });
  expect(response.ok()).toBe(true);
  const second = await response.json();
  await page.goto('/messages?conversation_id=' + first.id);
  await expect(page.getByRole('heading', { name: first.store_name, exact: true })).toBeVisible();
  await selectConversation(page, second.id);
  await expect(page.getByRole('heading', { name: other.name, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh conversation', exact: true }).click();
  await expect(page.getByRole('heading', { name: other.name, exact: true })).toBeVisible();
});

test('a buyer can review a single-store checkout without holding stock or clearing the cart', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.navigation.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const feed = page.getByRole('region', { name: 'Products from stores' });
  const response = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await (await cartButtonFromFeed(page)).click();
  const result = await (await response).json();
  const store = result.stores[0];
  const item = store.items[0];
  expect(result.stock_secured).toBe(false);
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: store.store_name, exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(`${item.variant_name} · ${item.quantity} ${item.unit_name}`, { exact: true })
  ).toBeVisible();
  await expect(page.locator('main')).not.toContainText(item.product_id);
  await expect(page.locator('main')).not.toContainText(store.store_id);
  const prepared = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
  );
  await page
    .getByRole('button', { name: `Review checkout from ${store.store_name}`, exact: true })
    .click();
  const checkout = await (await prepared).json();
  expect(checkout.snapshot.payable_total_minor).toBeNull();
  expect(checkout.payment_ready).toBe(false);
  await expect(page.getByRole('heading', { name: 'Review checkout', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await expect(
    page.getByText('A final payable total is not available yet.', { exact: false })
  ).toBeVisible();
  await expect(page.locator('main')).not.toContainText(checkout.id);
  await expect(page.locator('main')).not.toContainText(item.product_id);
  const availability = page.getByRole('region', { name: 'Current availability' });
  await page.getByRole('button', { name: 'Check prices and availability', exact: true }).click();
  await expect(availability).toContainText(
    'Prices, availability and selected terms still match this review.'
  );
  await page.route('**/api/v1/commerce/cart/checkouts/*/validate', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Synthetic validation outage' } })
  );
  await page.getByRole('button', { name: 'Check prices and availability', exact: true }).click();
  await expect(availability.getByRole('alert')).toContainText('Could not check this review.');
  await expect(availability).not.toContainText(
    'Prices, availability and selected terms still match this review.'
  );
  await page.unroute('**/api/v1/commerce/cart/checkouts/*/validate');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.getByRole('button', { name: 'Check prices and availability', exact: true }).click();
  await expect(availability).toContainText(
    'Prices, availability and selected terms still match this review.'
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole('banner')).toBeInViewport();
  await page.screenshot({ path: '/tmp/martsplaza-checkout-review-live.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/martsplaza-checkout-review-mobile.png', fullPage: true });
  await page.getByRole('link', { name: 'Back to your cart', exact: true }).click();
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await page
    .getByRole('button', { name: `Remove ${item.product_name} from cart`, exact: true })
    .click();
  await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
});

test('guest cart survives two tabs and reload, then carries into sign-in', async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await Promise.all([page.goto('/'), other.goto('/')]);
  const [firstButton, secondButton] = await Promise.all([
    cartButtonFromFeed(page),
    cartButtonFromFeed(other),
  ]);
  await expect(firstButton).toBeVisible();
  await expect(secondButton).toBeVisible();
  const firstAdded = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  const secondAdded = other.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await Promise.all([firstButton.click(), secondButton.click()]);
  const responses = await Promise.all([firstAdded, secondAdded]);
  for (const response of responses) expect(response.ok()).toBe(true);
  const result = await responses[0].json();
  const store = result.stores[0],
    item = store.items[0];
  expect(store.items).toHaveLength(1);
  const cookie = (await context.cookies()).find((c) => c.name === 'anonymous_session')!;
  expect(cookie.httpOnly).toBe(true);
  expect((await page.evaluate(() => document.cookie)).includes('anonymous_session')).toBe(false);
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(`${item.variant_name} · ${item.quantity} ${item.unit_name}`, { exact: true })
  ).toBeVisible();
  expect(
    (await context.cookies()).some(
      (c) => c.name === 'anonymous_session' && c.value === cookie.value
    )
  ).toBe(true);
  await other.goto('/cart');
  await expect(other.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: `Review checkout from ${store.store_name}`, exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', {
      name: `Sign in to review checkout from ${store.store_name}`,
      exact: true,
    })
  ).toBeVisible();
  await other.close();
  await page.getByRole('link', { name: 'Sign in to checkout', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(accounts.navigation.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  expect((await context.cookies()).some((c) => c.name === 'anonymous_session')).toBe(false);
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toBeVisible();
  await expect(
    page.getByText(`${item.variant_name} · ${item.quantity} ${item.unit_name}`, { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: `Review checkout from ${store.store_name}`, exact: true })
  ).toBeVisible();
  await expect(page.locator('main')).not.toContainText(item.product_id);
  await page
    .getByRole('button', { name: `Remove ${item.product_name} from cart`, exact: true })
    .click();
  await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
});

test('an unavailable guest session requires an explicit new-cart action', async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: 'anonymous_session',
      value: 'synthetic-unavailable-guest',
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  await page.goto('/cart');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Your guest cart session is no longer available'
  );
  const before = (await context.cookies()).find((c) => c.name === 'anonymous_session');
  expect(before?.value === 'synthetic-unavailable-guest').toBe(true);
  await expect(page.getByText('This starts an empty guest cart.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Start a new guest cart', exact: true }).click();
  await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
  const after = (await context.cookies()).find((c) => c.name === 'anonymous_session');
  expect(Boolean(after && after.value !== before?.value && after.httpOnly)).toBe(true);
});

test('merchant declares pickup and delivery, and buyer reviews exact fulfilment terms privately', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/seller');
  await page.goto('/fulfilment');
  const returnPolicy = page.getByRole('form', { name: 'Store return policy' });
  await expect(
    returnPolicy.getByRole('checkbox', { name: 'Allow change-of-mind returns' })
  ).not.toBeChecked();
  await returnPolicy.getByRole('checkbox', { name: 'Allow change-of-mind returns' }).check();
  await expect(returnPolicy.getByLabel('Days after verified receipt')).toHaveValue('7');
  await expect(returnPolicy.getByRole('checkbox', { name: 'Goods must be unused' })).toBeChecked();
  await expect(
    returnPolicy.getByRole('checkbox', { name: 'Goods must be unopened' })
  ).toBeChecked();
  await expect(returnPolicy.getByLabel('Return shipping', { exact: true })).toHaveValue('buyer');
  await expect(returnPolicy).toContainText('Opened food and perishable food are excluded');
  await returnPolicy.getByRole('checkbox', { name: 'Allow change-of-mind returns' }).uncheck();
  const form = page.getByRole('form', { name: 'Store fulfilment settings' });
  await form.getByLabel('Offer store pickup', { exact: true }).check();
  await form.getByLabel('Daily opening time', { exact: true }).fill('00:00');
  await form.getByLabel('Daily closing time', { exact: true }).fill('23:59');
  await form.getByRole('button', { name: 'Apply hours to every day', exact: true }).click();
  await form
    .getByLabel('I confirm this is a physical location where customers can collect orders', {
      exact: true,
    })
    .check();
  await form
    .getByLabel('Collection address', { exact: true })
    .fill('22 Synthetic Collection Road, Lagos');
  await form.getByLabel('Pickup fee (₦)', { exact: true }).fill('0');
  await form.getByLabel('Ready for pickup within (days)', { exact: true }).fill('2');
  await form.getByLabel('Offer seller delivery', { exact: true }).check();
  await form.getByLabel('Lagos', { exact: true }).check();
  await form.getByLabel('Delivery fee (₦)', { exact: true }).fill('1250');
  await form.getByLabel('Dispatch within (days)', { exact: true }).fill('3');
  await form
    .getByLabel('Estimated delivery after dispatch, from (days)', { exact: true })
    .fill('2');
  await form.getByLabel('Estimated delivery after dispatch, to (days)', { exact: true }).fill('4');
  const saving = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/fulfilment/merchant')
  );
  await form.getByRole('button', { name: 'Save fulfilment settings', exact: true }).click();
  const saved = await saving;
  expect(saved.status()).toBe(200);
  const configuration = await saved.json();
  await expect(
    page.getByRole('status').filter({ hasText: 'Fulfilment settings saved.' })
  ).toBeVisible();
  await page.reload();
  await expect(form.getByLabel('Collection address', { exact: true })).toHaveValue(
    '22 Synthetic Collection Road, Lagos'
  );
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = products.find(
    (p: { store: { name: string } }) => p.store.name === configuration.store_name
  );
  expect(product).toBeTruthy();
  const variant = product.variants.find(
    (v: { available: boolean; units: unknown[] }) => v.available && v.units.length
  );
  const unit = variant.units[0];
  const buyerContext = await browser.newContext();
  try {
    const buyer = await buyerContext.newPage();
    await buyer.goto('/login');
    await buyer.getByLabel('Email address', { exact: true }).fill(accounts.navigation.email);
    await buyer.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await buyer.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(buyer).toHaveURL('http://127.0.0.1:3011/');
    const cart = await (await buyer.request.get('/api/v1/commerce/cart')).json();
    const csrf = (await (await buyer.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    const added = await buyer.request.put('/api/v1/commerce/cart/items', {
      headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
      data: {
        expected_revision: cart.revision,
        product_id: product.id,
        variant_id: variant.id,
        unit_id: unit.id,
        quantity: unit.minimum_quantity,
      },
    });
    expect(added.ok()).toBe(true);
    await buyer.goto('/cart');
    const choice = buyer.getByRole('form', {
      name: `Checkout options from ${configuration.store_name}`,
    });
    await choice
      .getByRole('combobox', { name: `Fulfilment for ${configuration.store_name}`, exact: true })
      .selectOption('pickup');
    await expect(
      choice.getByText('Collect from 22 Synthetic Collection Road, Lagos', { exact: true })
    ).toBeVisible();
    const pickupResponse = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
    );
    await choice
      .getByRole('button', {
        name: `Review checkout from ${configuration.store_name}`,
        exact: true,
      })
      .click();
    const pickup = await (await pickupResponse).json();
    expect(pickup.snapshot.fulfilment_status).toBe('confirmed');
    expect(pickup.snapshot.fulfilment_fee_minor).toBe(0);
    await expect(
      buyer
        .getByRole('region', { name: 'Selected fulfilment' })
        .getByText('Store pickup', { exact: true })
    ).toBeVisible();
    await buyer.getByRole('link', { name: 'Back to your cart', exact: true }).click();
    await choice
      .getByRole('combobox', { name: `Fulfilment for ${configuration.store_name}`, exact: true })
      .selectOption('delivery');
    await choice.getByLabel('Recipient name', { exact: true }).fill('Synthetic Recipient');
    await choice.getByLabel('Recipient phone', { exact: true }).fill('+2348012345678');
    await choice
      .getByLabel('Delivery address', { exact: true })
      .fill('30 Private Synthetic Buyer Street');
    await choice.getByLabel('City', { exact: true }).fill('Ikeja');
    await choice.getByRole('combobox', { name: 'State', exact: true }).selectOption('Lagos');
    const deliveryResponse = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
    );
    await choice
      .getByRole('button', {
        name: `Review checkout from ${configuration.store_name}`,
        exact: true,
      })
      .click();
    const delivery = await (await deliveryResponse).json();
    expect(delivery.snapshot.fulfilment_fee_minor).toBe(125000);
    expect(delivery.snapshot.known_total_minor).toBe(
      delivery.snapshot.merchandise_subtotal_minor + 125000
    );
    expect(delivery.payment_ready).toBe(false);
    await buyer.getByRole('button', { name: 'Check prices and availability', exact: true }).click();
    await expect(buyer.getByRole('region', { name: 'Current availability' })).toContainText(
      'Prices, availability and selected terms still match this review.'
    );
    await expect(buyer.getByRole('region', { name: 'Selected fulfilment' })).toContainText(
      '30 Private Synthetic Buyer Street'
    );
    await expect(buyer.locator('main')).not.toContainText(delivery.id);
    const denied = await page.request.get('/api/v1/commerce/cart/checkouts/' + delivery.id);
    expect(denied.status()).toBe(404);
  } finally {
    await buyerContext.close();
  }
});

test('approved feed routes use live products, device saves and honest failures on mobile and desktop', async ({
  page,
}) => {
  test.setTimeout(60000);
  const items = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = items.find((p: { variants: { available: boolean }[] }) =>
    p.variants.some((v) => v.available)
  );
  expect(product).toBeTruthy();
  await page.goto(`/product/${product.id}`);
  await expect(
    page.getByRole('heading', { name: product.name, exact: true }).first()
  ).toBeVisible();
  await page
    .getByRole('button', { name: /^(Save for later|Saved to your account|Saved on this device)/ })
    .click();
  await page.goto('/saved');
  await expect(page.getByRole('heading', { name: product.name, exact: true })).toBeVisible();
  await page.getByRole('link', { name: product.store.name, exact: true }).first().click();
  await expect(page).toHaveURL(new RegExp(`/store/${product.store.id}$`));
  const scoped = await page.request.get(`/api/v1/catalog/products?store_id=${product.store.id}`);
  expect(
    (await scoped.json()).items.every(
      (p: { store: { id: string } }) => p.store.id === product.store.id
    )
  ).toBe(true);
  await expect(
    page.getByRole('textbox', { name: `Search ${product.store.name}`, exact: true })
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore other stores', exact: true })).toBeVisible();
  await page.goto('/');
  const post = page
    .getByRole('article', { name: `Product post from ${product.store.name}`, exact: true })
    .filter({ has: page.getByRole('heading', { name: product.name, exact: true }) })
    .first();
  const purchasePanel = post.getByLabel(`Purchase ${product.name}`, { exact: true });
  await expect(purchasePanel).toBeVisible();
  await expect(
    purchasePanel.getByRole('button', { name: `Talk price for ${product.name}`, exact: true })
  ).toBeVisible();
  await expect(
    purchasePanel.getByRole('link', { name: 'Choose options', exact: true })
  ).toBeVisible();
  await expect(post.getByText('Draft · add a photo before publishing')).toHaveCount(0);

  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await post.screenshot({ path: '/tmp/martsplaza-approved-feed-card-dark.png' });
  await page.route('**/api/v1/discovery/products?**', (r) =>
    r.fulfill({ status: 503, json: { detail: 'Synthetic discovery outage' } })
  );
  await page.reload();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Products could not be loaded' })
  ).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  await page.goto('/login');
  await page.route('**/api/v1/auth/google/start', (r) =>
    r.fulfill({ status: 503, json: { detail: 'Synthetic provider unavailable' } })
  );
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Google sign-in is unavailable' })
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('merchant dashboard persists availability and inventory never falls back to local demo records', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  const benefitNotice = page.getByRole('region', {
    name: 'Launch commission benefit',
    exact: true,
  });
  await expect(benefitNotice).toContainText('Your 30-day MartsPlaza commission waiver is active.');
  await expect(benefitNotice).toContainText('Payments and billing are not available yet.');

  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const headers = { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf };
  if ((await page.request.get('/api/v1/store/store')).status() === 404) {
    expect(
      (
        await page.request.post('/api/v1/store/create', {
          headers,
          data: { store_name: `Merchant review ${run}`, location: 'Synthetic Lagos' },
        })
      ).status()
    ).toBe(201);
  }
  await page.evaluate(() => {
    localStorage.setItem('mp_merchant_store', JSON.stringify({ name: 'Fake cached merchant' }));
    localStorage.setItem(
      'mp_merchant_products',
      JSON.stringify([{ id: 'sample-1', name: 'Fake cached product' }])
    );
  });
  await page.reload();
  await expect(page.getByLabel('Store proceeds overview', { exact: true })).toContainText(
    'Available proceeds'
  );
  await expect(
    page.getByRole('link', { name: 'View proceeds breakdown →', exact: true })
  ).toBeVisible();
  await expect(page.getByText('Fake cached merchant', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Manage availability', exact: true }).click();
  await page.getByLabel('Accept online orders', { exact: true }).uncheck();
  await page.getByRole('button', { name: 'Save availability', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Availability saved.' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Manage availability', exact: true }).click();
  await expect(page.getByLabel('Accept online orders', { exact: true })).not.toBeChecked();
  await page.getByLabel('Accept online orders', { exact: true }).check();
  await page.getByRole('button', { name: 'Save availability', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Availability saved.' })).toBeVisible();
  await page.route('**/api/v1/catalog/merchant/products?**', (r) =>
    r.fulfill({ status: 503, json: { detail: 'Synthetic inventory outage' } })
  );
  await page.goto('/inventory');
  await expect(
    page.getByRole('alert').filter({ hasText: 'Inventory could not be loaded' })
  ).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(page.getByText('Fake cached product', { exact: true })).toHaveCount(0);
  await page.goto('/add-product');
  await page.getByLabel('Product name *', { exact: true }).fill('Failed synthetic listing');
  await page.getByRole('combobox', { name: /^Category/ }).click();
  await page.getByRole('option', { name: 'Fashion & Apparel', exact: true }).click();
  await page.getByRole('combobox', { name: /^Subcategory/ }).click();
  await page.getByRole('option', { name: "Men's Clothing", exact: true }).click();
  await page.getByLabel('Selling Price (₦)', { exact: true }).fill('1000');
  await page.locator('#private-min').fill('800');
  await page.route('**/api/v1/catalog/merchant/products', (r) =>
    r.fulfill({ status: 503, json: { detail: 'Synthetic save outage' } })
  );
  await page.getByRole('button', { name: 'Save as draft', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Synthetic save outage' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save as draft', exact: true })).toBeDisabled();
  await expect(page).toHaveURL(/\/add-product$/);
});

test('guest cart edits exact quantities, refreshes stale revisions and hides cached items on outage', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/');
  const addedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/commerce/cart/items')
  );
  await (await cartButtonFromFeed(page)).click();
  const initial = await (await addedResponse).json();
  const store = initial.stores[0];
  const item = store.items[0];
  await page.goto('/cart');
  const quantity = page.getByRole('textbox', {
    name: `Quantity for ${item.product_name} · ${item.variant_name}`,
    exact: true,
  });
  const form = page.getByRole('form', {
    name: `Update quantity for ${item.product_name} · ${item.variant_name}`,
    exact: true,
  });
  await quantity.fill('0');
  await form.getByRole('button', { name: 'Apply quantity', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('Enter a positive quantity');
  const nextQuantity = String(Number(item.quantity) * 2);
  await quantity.fill(nextQuantity);
  const updateResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/commerce/cart/items')
  );
  await form.getByRole('button', { name: 'Apply quantity', exact: true }).click();
  const updatedResponse = await updateResponse;
  expect(updatedResponse.ok()).toBe(true);
  const updated = await updatedResponse.json();
  expect(updated.stock_secured).toBe(false);
  expect(updated.stores[0].items[0].quantity).toBe(nextQuantity);
  await page.reload();
  await expect(quantity).toHaveValue(nextQuantity);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('main')).not.toContainText(store.store_id);
  await expect(page.locator('main')).not.toContainText(item.product_id);
  await page.screenshot({ path: '/tmp/martsplaza-cart-live-dark.png', fullPage: true });

  // Another tab/device changes the server revision while this page keeps its old snapshot.
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const changed = await page.request.put('/api/v1/commerce/cart/items', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
    data: {
      expected_revision: updated.revision,
      product_id: item.product_id,
      variant_id: item.variant_id,
      unit_id: item.unit_id,
      quantity: item.quantity,
    },
  });
  expect(changed.ok()).toBe(true);
  const removalResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' && response.url().includes('/commerce/cart/items/')
  );
  await page
    .getByRole('button', { name: `Remove ${item.product_name} from cart`, exact: true })
    .click();
  expect((await removalResponse).status()).toBe(409);
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Your cart or this selection changed.'
  );
  await expect(quantity).toHaveValue(item.quantity);
  const current = await (await page.request.get('/api/v1/commerce/cart')).json();
  expect(current.stores[0].items[0].quantity).toBe(item.quantity);

  await page.route('**/api/v1/commerce/cart/session', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Synthetic cart outage' } })
  );
  await page.getByRole('button', { name: 'Refresh cart', exact: true }).click();
  await expect(
    page.getByRole('main').getByRole('alert').filter({ hasText: 'Your cart could not be loaded.' })
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: item.product_name, exact: true })).toHaveCount(0);
  await page.unroute('**/api/v1/commerce/cart/session');
  await page.getByRole('button', { name: 'Refresh cart', exact: true }).click();
  await expect(quantity).toHaveValue(item.quantity);
  await page
    .getByRole('button', { name: `Remove ${item.product_name} from cart`, exact: true })
    .click();
  await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
});

test('product detail quotes real variant and measure selections and never purchases a failed quote', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const headers = { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf };
  const created = await page.request.post('/api/v1/catalog/merchant/products', {
    headers,
    data: {
      name: `Measured detail ${run}`,
      category: 'Grains & legumes',
      description: 'Synthetic measured selection for browser validation.',
      quantity_kind: 'measure',
      base_unit: 'kg',
      price_basis_quantity: '1',
      asking_price_minor: 100000,
      private_minimum_minor: 80000,
      negotiable: true,
    },
  });
  expect(created.status()).toBe(201);
  const draft = await created.json();
  const variants = [];
  for (const [grade, price] of [
    ['Premium', 100000],
    ['Value', 90000],
  ] as const) {
    const response = await page.request.post(
      `/api/v1/catalog/merchant/products/${draft.id}/variants`,
      {
        headers,
        data: {
          sku: `DETAIL-${grade}-${run}`,
          attributes: { Grade: grade },
          asking_price_minor: price,
          units: [
            { name: 'kg', base_units_per_unit: '1', minimum_quantity: '0.5', increment: '0.5' },
            {
              name: 'Bowl',
              description: 'One bowl is exactly 1.5 kg.',
              base_units_per_unit: '1.5',
              minimum_quantity: '1',
              increment: '1',
            },
          ],
        },
      }
    );
    expect(response.status()).toBe(201);
    const variant = await response.json();
    variants.push(variant);
    const movement = await page.request.post(
      `/api/v1/catalog/merchant/variants/${variant.id}/movements`,
      {
        headers,
        data: {
          command_id: randomUUID(),
          unit_id: variant.units.find((unit: { name: string }) => unit.name === 'kg').id,
          kind: 'restock',
          quantity: '20',
          reason: 'Synthetic product detail stock',
          expected_version: variant.version,
        },
      }
    );
    expect(movement.status()).toBe(201);
  }
  const uploaded = await page.request.post(`/api/v1/media/merchant/products/${draft.id}`, {
    headers,
    multipart: {
      file: {
        name: 'product.png',
        mimeType: 'image/png',
        buffer: readFileSync(resolve(process.cwd(), 'e2e/fixtures/product.png')),
      },
    },
  });
  expect(uploaded.status()).toBe(201);
  const latest = await (
    await page.request.get(`/api/v1/catalog/merchant/products/${draft.id}`)
  ).json();
  const publish = await page.request.patch(`/api/v1/catalog/merchant/products/${draft.id}`, {
    headers,
    data: { expected_version: latest.version, state: 'published' },
  });
  expect(publish.status()).toBe(200);
  const product = await (await page.request.get(`/api/v1/catalog/products/${draft.id}`)).json();
  expect(JSON.stringify(product)).not.toContain('private_minimum');
  fixture('project');
  expect((await page.request.post('/api/v1/auth/logout', { headers })).status()).toBe(200);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.navigation.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  await page.goto(`/product/${product.id}`);
  await expect(page.getByRole('heading', { name: product.name, exact: true })).toBeVisible();
  const variantChoice = page.getByRole('combobox', { name: 'Choose your option', exact: true });
  const measureChoice = page.getByRole('combobox', { name: 'Selling measure', exact: true });
  const quantity = page.getByRole('textbox', { name: 'Product quantity', exact: true });
  const total = page.getByRole('region', { name: 'Selection total', exact: true });
  await page.getByText('Details & measurements', { exact: true }).click();
  await expect(page.getByText('Measured goods', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Enlarge photo', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: `${product.name} enlarged product photo`, exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const premium = variants[0];
  const value = variants[1];
  const premiumKg = premium.units.find((unit: { name: string }) => unit.name === 'kg');
  const premiumBowl = premium.units.find((unit: { name: string }) => unit.name === 'Bowl');
  await variantChoice.selectOption(premium.id);
  await measureChoice.selectOption(premiumKg.id);
  await expect(quantity).toHaveValue('0.5');
  await expect(total).toContainText('₦500.00');
  await quantity.fill('0.25');
  await expect(page.locator('main').getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toHaveCount(0);
  await quantity.fill('0.75');
  await expect(page.locator('main').getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toHaveCount(0);
  await quantity.fill('1.5');
  await expect(total).toContainText('₦1,500.00');
  await measureChoice.selectOption(premiumBowl.id);
  await expect(quantity).toHaveValue('1');
  await expect(total).toContainText('₦1,500.00');
  await variantChoice.selectOption(value.id);
  const valueKg = value.units.find((unit: { name: string }) => unit.name === 'kg');
  await measureChoice.selectOption(valueKg.id);
  await expect(quantity).toHaveValue('0.5');
  await expect(total).toContainText('₦450.00');
  await quantity.fill('2');
  await expect(total).toContainText('₦1,800.00');
  const added = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  const cartResponse = await added;
  expect(cartResponse.ok()).toBe(true);
  const cart = await cartResponse.json();
  const selected = cart.stores
    .flatMap((store: { items: { product_id: string }[] }) => store.items)
    .find((item: { product_id: string }) => item.product_id === product.id);
  expect(selected.variant_id).toBe(value.id);
  expect(selected.unit_id).toBe(valueKg.id);
  expect(selected.quantity).toBe('2');
  expect(selected.total_minor).toBe(180000);
  expect(cart.stock_secured).toBe(false);
  await page
    .getByRole('button', { name: /^(Save for later|Saved to your account|Saved on this device)/ })
    .click();
  await expect(
    page.getByRole('button', {
      name: /^(Save for later|Saved to your account|Saved on this device)/,
    })
  ).toHaveAttribute('aria-pressed', 'true');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('main')).not.toContainText(product.id);
  await expect(page.locator('main')).not.toContainText(value.id);
  await expect(page.locator('main')).not.toContainText(product.store.id);
  const relatedProducts = page.getByRole('region', {
    name: `More products from ${product.store.name}`,
    exact: true,
  });
  const relatedName = relatedProducts.locator('h3').first();
  await expect(relatedName).toBeVisible();
  await relatedName.scrollIntoViewIfNeeded();
  await expect(relatedName).toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/martsplaza-product-detail-live-dark.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/martsplaza-product-detail-live-mobile.png', fullPage: true });
  await page.route(`**/api/v1/catalog/products/${product.id}/quote?**`, (route) =>
    route.fulfill({ status: 503, json: { detail: 'Synthetic selection quote outage' } })
  );
  await quantity.fill('2.5');
  await expect(page.locator('main').getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Talk price with Marts', exact: true })
  ).toBeDisabled();
  await expect(total).not.toContainText('₦1,800.00');
  await page.unroute(`**/api/v1/catalog/products/${product.id}/quote?**`);
  await quantity.fill('3');
  await expect(total).toContainText('₦2,700.00');
  let releaseOldQuote!: () => void;
  let oldQuoteStarted!: () => void;
  let oldQuoteFinished!: () => void;
  const release = new Promise<void>((resolve) => {
    releaseOldQuote = resolve;
  });
  const started = new Promise<void>((resolve) => {
    oldQuoteStarted = resolve;
  });
  const finished = new Promise<void>((resolve) => {
    oldQuoteFinished = resolve;
  });
  await page.route(`**/api/v1/catalog/products/${product.id}/quote?**`, async (route) => {
    if (new URL(route.request().url()).searchParams.get('quantity') !== '3.5') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    oldQuoteStarted();
    await release;
    // A cancelled obsolete quote is also safe: it cannot replace the newest selection.
    await route.fulfill({ response }).catch(() => undefined);
    oldQuoteFinished();
  });
  await quantity.fill('3.5');
  await started;
  await quantity.fill('4');
  await expect(total).toContainText('₦3,600.00');
  releaseOldQuote();
  await finished;
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  await expect(quantity).toHaveValue('4');
  await expect(total).toContainText('₦3,600.00');
  await page.unroute(`**/api/v1/catalog/products/${product.id}/quote?**`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const storeSearch = page.getByRole('textbox', {
    name: `Search ${product.store.name}`,
    exact: true,
  });
  const searched = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === '/api/v1/discovery/products' &&
      url.searchParams.get('q') === 'Measured detail'
    );
  });
  await storeSearch.fill('Measured detail');
  await storeSearch.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/store/${product.store.id}[?]q=`));
  const result = await searched;
  expect(result.ok()).toBe(true);
  const scoped = await result.json();
  expect(scoped.ordering).toBe('relevance');
  await expect(page.getByRole('group', { name: 'Feed order', exact: true })).toHaveCount(0);
  expect(scoped.items.some((p: { id: string }) => p.id === product.id)).toBe(true);
  expect(
    scoped.items.every((p: { store: { id: string } }) => p.store.id === product.store.id)
  ).toBe(true);
  await expect(
    page.getByRole('textbox', { name: `Search ${product.store.name}`, exact: true })
  ).toHaveValue('Measured detail');
});

test('discovery preferences persist, nearby is explicit and empty store search never widens scope', async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  async function signIn(target: Page, email: string) {
    await target.goto('/login');
    await target.getByLabel('Email address', { exact: true }).fill(email);
    await target.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await target.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(target).not.toHaveURL(/\/login$/);
  }
  async function csrfHeaders(target: Page) {
    const csrf = (await (await target.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    return { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf };
  }
  async function publishSelection(target: Page, name: string, category: string) {
    const headers = await csrfHeaders(target);
    const created = await target.request.post('/api/v1/catalog/merchant/products', {
      headers,
      data: {
        name,
        category,
        description: 'Synthetic discovery ordering selection.',
        asking_price_minor: 200000,
        quantity_kind: 'count',
        base_unit: 'item',
        negotiable: false,
      },
    });
    expect(created.status()).toBe(201);
    const product = await created.json();
    const added = await target.request.post(
      `/api/v1/catalog/merchant/products/${product.id}/variants`,
      {
        headers,
        data: {
          sku: name,
          attributes: { Option: 'Standard' },
          units: [
            { name: 'item', base_units_per_unit: '1', minimum_quantity: '1', increment: '1' },
          ],
        },
      }
    );
    expect(added.status()).toBe(201);
    const variant = await added.json();
    expect(
      (
        await target.request.post(`/api/v1/catalog/merchant/variants/${variant.id}/movements`, {
          headers,
          data: {
            command_id: randomUUID(),
            unit_id: variant.units[0].id,
            kind: 'restock',
            quantity: '10',
            reason: 'Synthetic discovery stock',
            expected_version: variant.version,
          },
        })
      ).status()
    ).toBe(201);
    const latest = await (
      await target.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
    ).json();
    expect(
      (
        await target.request.patch(`/api/v1/catalog/merchant/products/${product.id}`, {
          headers,
          data: { expected_version: latest.version, state: 'published' },
        })
      ).status()
    ).toBe(200);
    return (await target.request.get(`/api/v1/catalog/products/${product.id}`)).json();
  }

  await signIn(page, accounts.merchant.email);
  const merchantLocationResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/v1/discovery/merchant-location' &&
      response.request().method() === 'GET'
  );
  await page.goto('/discovery-location');
  expect((await merchantLocationResponse).ok()).toBe(true);
  const locationForm = page.getByRole('form', { name: 'Store discovery location', exact: true });
  await expect(locationForm).toBeVisible();
  await locationForm.getByLabel('Discovery state', { exact: true }).selectOption('Lagos');
  await locationForm.getByLabel('Latitude', { exact: true }).fill('6.6018');
  await locationForm.getByLabel('Longitude', { exact: true }).fill('3.3515');
  await locationForm.getByRole('button', { name: 'Save discovery location', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Discovery location saved.' })
  ).toBeVisible();
  await page.reload();
  await expect(locationForm.getByLabel('Discovery state', { exact: true })).toHaveValue('Lagos');
  await expect(locationForm.getByLabel('Latitude', { exact: true })).toHaveValue('6.6018');
  await expect(locationForm.getByLabel('Longitude', { exact: true })).toHaveValue('3.3515');
  const merchantHeaders = await csrfHeaders(page);
  const ownStore = (await (await page.request.get('/api/v1/store/store')).json()).data;
  expect(
    (
      await page.request.put('/api/v1/discovery/merchant-location', {
        headers: merchantHeaders,
        data: { state: 'Lagos', latitude: 6.6018, longitude: 3.3515 },
      })
    ).status()
  ).toBe(200);
  expect(
    (
      await page.request.patch(`/api/v1/store/update/${ownStore.id}`, {
        headers: merchantHeaders,
        data: {
          merchant_presence: 'away',
          accepting_orders: true,
          business_hours: {
            mon: null,
            tue: null,
            wed: null,
            thu: null,
            fri: null,
            sat: null,
            sun: null,
          },
        },
      })
    ).status()
  ).toBe(200);
  const fashion = await publishSelection(page, `Interest fashion ${run}`, 'Fashion');
  const otherContext = await browser.newContext();
  let electronics;
  try {
    const otherMerchant = await otherContext.newPage();
    await signIn(otherMerchant, accounts.onboarding.email);
    const headers = await csrfHeaders(otherMerchant);
    expect(
      (
        await otherMerchant.request.put('/api/v1/discovery/merchant-location', {
          headers,
          data: { state: 'FCT', latitude: 9.0765, longitude: 7.3986 },
        })
      ).status()
    ).toBe(200);
    electronics = await publishSelection(otherMerchant, `Latest electronics ${run}`, 'Electronics');
  } finally {
    await otherContext.close();
  }
  fixture('project');
  expect(
    (await page.request.post('/api/v1/auth/logout', { headers: merchantHeaders })).status()
  ).toBe(200);
  await signIn(page, accounts.discovery.email);
  const buyerHeaders = await csrfHeaders(page);
  const initialPreferences = await (await page.request.get('/api/v1/discovery/preferences')).json();
  expect(
    (
      await page.request.post('/api/v1/discovery/preferences/reset', {
        headers: buyerHeaders,
        data: { expected_revision: initialPreferences.revision },
      })
    ).status()
  ).toBe(200);
  await page.goto('/');
  const feed = page.getByRole('region', { name: 'Products from stores' });
  await expect(feed.getByRole('heading', { name: fashion.name, exact: true })).toBeVisible();
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toBeVisible();

  const openPreferences = async () => {
    await page.getByRole('button', { name: 'Feed preferences', exact: true }).click();
    const dialog = page.getByRole('dialog', {
      name: 'A feed that feels more like you.',
      exact: true,
    });
    await expect(dialog).toBeVisible();
    return dialog;
  };
  let dialog = await openPreferences();
  await dialog.getByRole('checkbox', { name: 'Fashion', exact: true }).check();
  await dialog
    .getByRole('checkbox', { name: 'Personalize from my interests and activity', exact: true })
    .check();
  await dialog.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  const posts = feed.getByRole('article');
  await expect(
    posts.first().getByRole('heading', { name: fashion.name, exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Latest', exact: true }).click();
  await expect(
    posts.first().getByRole('heading', { name: electronics.name, exact: true })
  ).toBeVisible();
  await page.reload();
  dialog = await openPreferences();
  await expect(dialog.getByRole('checkbox', { name: 'Fashion', exact: true })).toBeChecked();
  const persisted = await (await page.request.get('/api/v1/discovery/preferences')).json();
  expect(persisted.interests).toEqual(['Fashion']);
  expect(persisted.personalization_enabled).toBe(true);

  await dialog
    .getByRole('combobox', { name: 'Discovery location', exact: true })
    .selectOption({ label: 'State' });
  await dialog
    .getByRole('combobox', { name: 'Preferred state', exact: true })
    .selectOption('Lagos');
  await dialog.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(feed.getByRole('heading', { name: fashion.name, exact: true })).toBeVisible();
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toHaveCount(0);

  await page.context().grantPermissions(['geolocation'], { origin: 'http://127.0.0.1:3011' });
  await page.context().setGeolocation({ latitude: 6.6018, longitude: 3.3515 });
  dialog = await openPreferences();
  await dialog
    .getByRole('combobox', { name: 'Discovery location', exact: true })
    .selectOption({ label: 'Near me' });
  await dialog.getByRole('button', { name: 'Use current location', exact: true }).click();
  await dialog.getByRole('spinbutton', { name: 'Nearby radius (km)', exact: true }).fill('25');
  await dialog.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(feed.getByRole('heading', { name: fashion.name, exact: true })).toBeVisible();
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toHaveCount(0);
  const nearby = await (await page.request.get('/api/v1/discovery/preferences')).json();
  expect(nearby.latitude).toBeCloseTo(6.6018);
  expect(nearby.longitude).toBeCloseTo(3.3515);
  expect(nearby.radius_km).toBe(25);
  await page.reload();
  await expect(feed.getByRole('heading', { name: fashion.name, exact: true })).toBeVisible();
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toHaveCount(0);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.getByRole('button', { name: 'Switch to dark mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('main')).not.toContainText(fashion.id);
  await expect(page.locator('main')).not.toContainText(fashion.store.id);
  await page.screenshot({ path: '/tmp/martsplaza-discovery-nearby-live-dark.png', fullPage: true });

  dialog = await openPreferences();
  await dialog.getByRole('button', { name: 'Reset discovery preferences', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  const reset = await (await page.request.get('/api/v1/discovery/preferences')).json();
  expect(reset.interests).toEqual([]);
  expect(reset.location).toBeNull();
  expect(reset.state).toBeNull();
  expect(reset.latitude).toBeNull();
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toBeVisible();
  const noLocality = await page.request.get('/api/v1/discovery/products', {
    params: { location: `No matching locality ${run}`, mode: 'for_you' },
  });
  expect(noLocality.ok()).toBe(true);
  expect((await noLocality.json()).items).toHaveLength(0);

  await page.goto(`/store/${fashion.store.id}`);
  const availability = page.getByRole('group', { name: 'Store availability', exact: true });
  await expect(availability).toContainText('Merchant away');
  await expect(availability).toContainText('Accepting online orders');
  await expect(availability).toContainText('Physical store closed now');
  await page.getByRole('button', { name: 'About & Hours', exact: true }).click();
  await expect(page.getByText('mon: Closed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Catalog Products', exact: true }).click();
  const scopedResult = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === '/api/v1/discovery/products' &&
      url.searchParams.get('q') === 'Latest electronics' &&
      url.searchParams.get('store_id') === fashion.store.id
    );
  });
  await page
    .getByRole('textbox', { name: `Search ${fashion.store.name}`, exact: true })
    .fill('Latest electronics');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  expect((await (await scopedResult).json()).items).toHaveLength(0);
  await expect(feed.getByRole('heading', { name: electronics.name, exact: true })).toHaveCount(0);
  await expect(feed).toContainText(/this store/i);
  await expect(page).toHaveURL(new RegExp(`/store/${fashion.store.id}`));
  await page.getByRole('link', { name: 'Explore other stores', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const countPost = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: fashion.name, exact: true }) });
  const countPanel = countPost.getByLabel(`Purchase ${fashion.name}`, { exact: true });
  await countPanel.scrollIntoViewIfNeeded();
  const directCart = countPanel.getByRole('button', { name: 'Add to cart', exact: true });
  await expect(directCart).toBeVisible();
  const added = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await directCart.click();
  const cartResponse = await added;
  expect(cartResponse.ok()).toBe(true);
  const countCart = await cartResponse.json();
  expect(countCart.stock_secured).toBe(false);
  expect(
    countCart.stores
      .flatMap((store: { items: { product_id: string }[] }) => store.items)
      .some((item: { product_id: string }) => item.product_id === fashion.id)
  ).toBe(true);
  // Restore the merchant's declared pickup hours for later ordered scenarios.
  const restoring = await browser.newContext();
  try {
    const owner = await restoring.newPage();
    await signIn(owner, accounts.merchant.email);
    expect(
      (
        await owner.request.patch(`/api/v1/store/update/${ownStore.id}`, {
          headers: await csrfHeaders(owner),
          data: { business_hours: ownStore.business_hours },
        })
      ).status()
    ).toBe(200);
    merchantCookies = await restoring.cookies();
  } finally {
    await restoring.close();
  }
});

test('merchant gallery order and cover persist and buyers can explore only managed product photos', async ({
  page,
}) => {
  test.setTimeout(60000);
  expect(merchantCookies.length).toBeGreaterThan(0);
  await page.context().addCookies(merchantCookies);
  await page.goto('/seller');
  await expect(page).toHaveURL(/\/seller$/);
  const products = (await (await page.request.get('/api/v1/catalog/merchant/products')).json())
    .items;
  const product = products.find((item: { name: string }) => item.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  const before = await (await page.request.get(`/api/v1/catalog/products/${product.id}`)).json();
  expect(before.images).toHaveLength(1);
  const originalPhoto = before.images[0];
  await page.goto(`/add-product?id=${product.id}`);
  await page
    .getByLabel(/^Product photo \(JPEG/)
    .setInputFiles(resolve(process.cwd(), 'e2e/fixtures/product.png'));
  const uploadedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().endsWith(`/media/merchant/products/${product.id}`)
  );
  await page.getByRole('button', { name: 'Upload photo', exact: true }).click();
  const uploaded = await uploadedResponse;
  expect(uploaded.status()).toBe(201);
  const addedPhoto = await uploaded.json();
  expect(addedPhoto.id).not.toBe(originalPhoto.id);
  await expect(page.getByRole('button', { name: 'Make photo 2 cover', exact: true })).toBeVisible();
  const reorderedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'PATCH' &&
      response.url().endsWith(`/media/merchant/products/${product.id}/gallery`)
  );
  await page.getByRole('button', { name: 'Make photo 2 cover', exact: true }).click();
  expect((await reorderedResponse).status()).toBe(200);
  const reordered = await (await page.request.get(`/api/v1/catalog/products/${product.id}`)).json();
  expect(reordered.images.map((photo: { id: string }) => photo.id)).toEqual([
    addedPhoto.id,
    originalPhoto.id,
  ]);
  expect(reordered.image_url).toBe(addedPhoto.url);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove photo 2', exact: true })).toBeVisible();
  await page.goto('/');
  const feedPost = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: product.name, exact: true }) });
  const carousel = feedPost.getByRole('region', { name: `${product.name} images`, exact: true });
  await expect(
    carousel.getByRole('link', { name: `View ${product.name}, image 1 of 2`, exact: true })
  ).toBeVisible();
  await carousel.getByRole('button', { name: 'Next product image', exact: true }).click();
  await expect(carousel.getByText('2 / 2', { exact: true })).toBeVisible();
  await page.goto(`/product/${product.id}`);
  const first = page.getByRole('button', { name: 'View product photo 1', exact: true });
  const second = page.getByRole('button', { name: 'View product photo 2', exact: true });
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Previous product photo', exact: true }).click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Next product photo', exact: true }).click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Enlarge photo', exact: true }).click();
  const enlarged = page.getByRole('dialog', {
    name: `${product.name} enlarged product photo`,
    exact: true,
  });
  await expect(enlarged).toBeVisible();
  await expect(enlarged).toContainText('Photo 2 of 2');
  await enlarged.getByRole('button', { name: 'Previous enlarged photo', exact: true }).click();
  await expect(enlarged).toContainText('Photo 1 of 2');
  await enlarged.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(enlarged).not.toBeVisible();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.screenshot({ path: '/tmp/martsplaza-product-gallery-live.png', fullPage: true });
  await page.goto(`/add-product?id=${product.id}`);
  const removedResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      response.url().includes(`/media/merchant/products/${product.id}/photos/`)
  );
  await page.getByRole('button', { name: 'Remove photo 2', exact: true }).click();
  expect((await removedResponse).status()).toBe(204);
  const remaining = await (await page.request.get(`/api/v1/catalog/products/${product.id}`)).json();
  expect(remaining.images.map((photo: { id: string }) => photo.id)).toEqual([addedPhoto.id]);
  expect((await page.request.get(new URL(originalPhoto.url).pathname)).status()).toBe(404);
  await page.goto(`/product/${product.id}`);
  await expect(
    page.getByRole('button', { name: 'View product photo 1', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'View product photo 2', exact: true })).toHaveCount(
    0
  );
  merchantCookies = await page.context().cookies();
});

test('merchant promotion persists and buyer explicitly reviews its real discount without payment', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  expect(merchantCookies.length).toBeGreaterThan(0);
  await page.context().addCookies(merchantCookies);
  await page.goto('/seller');
  await page.goto('/promotions');
  const form = page.getByRole('form', { name: 'Store promotion settings' });
  await form.getByLabel('Enable this store promotion', { exact: true }).check();
  await form.getByLabel('Promotion title', { exact: true }).fill('Synthetic launch savings');
  await form.getByLabel('Discount amount (₦)', { exact: true }).fill('100');
  await form.getByLabel('Eligible products', { exact: true }).selectOption('selected');
  await form.getByLabel('Synthetic rice (published)', { exact: true }).check();
  const saving = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/promotions/merchant')
  );
  await form.getByRole('button', { name: 'Save promotion', exact: true }).click();
  expect((await saving).status()).toBe(200);
  await expect(page.getByRole('status').filter({ hasText: 'Promotion saved.' })).toBeVisible();
  await page.reload();
  await expect(form.getByLabel('Discount amount (₦)', { exact: true })).toHaveValue('100.00');
  await expect(form.getByLabel('Synthetic rice (published)', { exact: true })).toBeChecked();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.screenshot({ path: '/tmp/martsplaza-promotion-merchant.png', fullPage: true });
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = products.find((p: { name: string }) => p.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  const buyerContext = await browser.newContext();
  try {
    const buyer = await buyerContext.newPage();
    await buyer.goto('/login');
    await buyer.getByLabel('Email address', { exact: true }).fill(accounts.discovery.email);
    await buyer.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await buyer.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(buyer).toHaveURL('http://127.0.0.1:3011/');
    await buyer.goto(`/product/${product.id}`);
    const adding = buyer.waitForResponse(
      (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
    );
    await buyer.getByRole('button', { name: 'Add to cart', exact: true }).click();
    expect((await adding).ok()).toBe(true);
    await buyer.goto('/cart');
    const promotion = buyer.getByRole('checkbox', { name: /^Use this store promotion:/ });
    await expect(promotion).not.toBeChecked();
    await promotion.check();
    const reviewing = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
    );
    await buyer
      .getByRole('button', { name: `Review checkout from ${product.store.name}`, exact: true })
      .click();
    const response = await reviewing;
    expect(response.status()).toBe(201);
    const review = await response.json();
    expect(review.snapshot.promotion.discount_minor).toBe(10000);
    expect(
      review.snapshot.merchandise_before_discount_minor - review.snapshot.merchandise_subtotal_minor
    ).toBe(10000);
    expect(review.payment_ready).toBe(false);
    expect(review.creates_order).toBe(false);
    expect(review.stock_secured).toBe(false);
    expect(review.snapshot.payable_total_minor).toBeNull();
    await expect(buyer.getByRole('complementary', { name: 'Checkout summary' })).toContainText(
      'Synthetic launch savings'
    );
    await expect(buyer.locator('main')).not.toContainText(product.id);
    for (const width of [320, 390, 1440]) {
      await buyer.setViewportSize({ width, height: 1000 });
      expect(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
    }
    await buyer.screenshot({ path: '/tmp/martsplaza-promotion-review.png', fullPage: true });
    await form.getByLabel('Discount amount (₦)', { exact: true }).fill('150');
    const changing = page.waitForResponse(
      (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/promotions/merchant')
    );
    await form.getByRole('button', { name: 'Save promotion', exact: true }).click();
    expect((await changing).status()).toBe(200);
    const validating = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/validate')
    );
    await buyer.getByRole('button', { name: 'Check prices and availability', exact: true }).click();
    expect((await (await validating).json()).status).toBe('changed');
    const original = await (
      await buyer.request.get(`/api/v1/commerce/cart/checkouts/${review.id}`)
    ).json();
    expect(original.snapshot.promotion.discount_minor).toBe(10000);
  } finally {
    checkoutBuyerCookies = await buyerContext.cookies();
    await buyerContext.close();
    await form.getByLabel('Enable this store promotion', { exact: true }).uncheck();
    await form.getByRole('button', { name: 'Save promotion', exact: true }).click();
  }
});

test('buyer submits one unpaid order once, keeps other stores, downloads details and cancels safely', async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  expect(checkoutBuyerCookies.length).toBeGreaterThan(0);
  await page.context().addCookies(checkoutBuyerCookies);
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const otherProduct = products.find((p: { name: string }) =>
    p.name.startsWith('Latest electronics')
  );
  expect(otherProduct).toBeTruthy();
  await page.goto(`/product/${otherProduct.id}`);
  const adding = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  expect((await adding).status()).toBe(200);
  await page.goto('/cart');
  const before = await (await page.request.get('/api/v1/commerce/cart')).json();
  const selected = before.stores.find((store: { items: { product_name: string }[] }) =>
    store.items.some((i) => i.product_name === 'Synthetic rice')
  );
  expect(selected).toBeTruthy();
  const others = before.stores.filter(
    (store: { store_id: string }) => store.store_id !== selected.store_id
  );
  expect(others.length).toBeGreaterThan(0);
  const choice = page.getByRole('form', { name: `Checkout options from ${selected.store_name}` });
  await choice
    .getByRole('combobox', { name: `Fulfilment for ${selected.store_name}`, exact: true })
    .selectOption('pickup');
  const preparing = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
  );
  await choice
    .getByRole('button', { name: `Review checkout from ${selected.store_name}`, exact: true })
    .click();
  const review = await (await preparing).json();
  expect(review.snapshot.fulfilment_status).toBe('confirmed');
  const create = page.getByRole('button', { name: 'Create unpaid order', exact: true });
  await expect(create).toBeDisabled();
  await page
    .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
    .check();
  const submitting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/submit')
  );
  await create.click();
  const response = await submitting;
  expect(response.status()).toBe(201);
  const command = response.request().postDataJSON();
  const order = await response.json();
  expect(order.payment_ready).toBe(false);
  expect(order.stock_secured).toBe(false);
  expect(order.fulfilment_authorized).toBe(false);
  expect(order.status).toBe('unpaid');
  await expect(page).toHaveURL(new RegExp(`/orders/${order.id}$`));
  await expect(page.getByRole('heading', { name: order.reference, exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Unpaid order status' })).toContainText(
    'Stock is not reserved'
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: order.reference, exact: true })).toBeVisible();
  await expect(page.getByText(/^These unpaid checkout details may be removed after/)).toContainText(
    new Date(order.retention_expires_at).toLocaleDateString()
  );
  expect(Date.parse(order.retention_expires_at) - Date.parse(order.expires_at)).toBe(
    Number(process.env.COMMERCE_RETENTION_DAYS ?? 30) * 86400000
  );
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const headers = { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf };
  const replay = await page.request.post(`/api/v1/commerce/cart/checkouts/${review.id}/submit`, {
    headers,
    data: command,
  });
  expect(replay.status()).toBe(201);
  expect((await replay.json()).id).toBe(order.id);
  const after = await (await page.request.get('/api/v1/commerce/cart')).json();
  expect(after.stores).toEqual(others);
  expect(after.revision).toBe(before.revision + 1);
  const sellerContext = await browser.newContext();
  try {
    await sellerContext.addCookies(merchantCookies);
    expect((await sellerContext.request.get(`/api/v1/commerce/orders/${order.id}`)).status()).toBe(
      404
    );
  } finally {
    await sellerContext.close();
  }
  const validatingOrder = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/validate')
  );
  await page.getByRole('button', { name: 'Check order availability', exact: true }).click();
  expect((await (await validatingOrder).json()).status).toBe('current');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download order details', exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(`${order.reference}.json`);
  const exported = JSON.parse(readFileSync((await download.path())!, 'utf8'));
  expect(exported.reference).toBe(order.reference);
  expect(exported.financial_terms).toBeUndefined();
  await expect(page.locator('main')).not.toContainText(order.id);
  await expect(page.locator('main')).not.toContainText(selected.store_id);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({ path: '/tmp/martsplaza-unpaid-order-live.png', fullPage: true });
  await page.getByRole('checkbox', { name: 'Cancel this unpaid order', exact: true }).check();
  const cancelling = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/cancel')
  );
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  expect((await (await cancelling).json()).status).toBe('cancelled');
  await expect(page.getByRole('region', { name: 'Unpaid order status' })).toContainText(
    'cancelled'
  );
  await page.getByRole('link', { name: 'All your orders', exact: true }).click();
  await page
    .getByRole('group', { name: 'Filter orders' })
    .getByRole('button', { name: /^Cancelled\s*\d*$/ })
    .click();
  await page
    .getByRole('search', { name: 'Search your orders' })
    .getByRole('searchbox')
    .fill(order.reference);
  await page
    .getByRole('search', { name: 'Search your orders' })
    .getByRole('button', { name: 'Search', exact: true })
    .click();
  await expect(
    page.getByRole('link', { name: `View order ${order.reference}`, exact: true })
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({ path: '/tmp/martsplaza-order-history-live.png', fullPage: true });
  await page.route('**/api/v1/commerce/orders?*', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: '{"detail":"Synthetic service unavailable"}',
    })
  );
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('could not be loaded');
  await expect(
    page.getByRole('link', { name: `View order ${order.reference}`, exact: true })
  ).toHaveCount(0);
});

test('merchant reservation policy secures real agreement stock through checkout and releases on cancellation', async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  await page.context().addCookies(merchantCookies);
  const products = (await (await page.request.get('/api/v1/catalog/merchant/products')).json())
    .items;
  const product = products.find((p: { name: string }) => p.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  await page.goto(`/selling-preferences?product_id=${product.id}`);
  const policy = page.getByRole('radio', { name: /^Reserve after agreement/ });
  await policy.check();
  await page
    .getByRole('spinbutton', { name: 'Reservation duration (minutes)', exact: true })
    .fill('30');
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Preferences saved.');
  const before = await (
    await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
  ).json();
  const variant = before.variants.find((v: { active: boolean }) => v.active);
  const buyerContext = await browser.newContext();
  try {
    await buyerContext.addCookies(checkoutBuyerCookies);
    const buyer = await buyerContext.newPage();
    const csrf = (await (await buyer.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    const headers = { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf };
    const relationship = await buyer.request.post('/api/v1/conversations', {
      headers,
      data: { store_id: product.store.id },
    });
    expect(relationship.ok()).toBe(true);
    const conv = await relationship.json();
    await buyer.goto('/messages');
    await selectConversation(buyer, conv.id);
    const toggle = buyer.getByRole('button', {
      name: '▼ Negotiate another product from this merchant',
      exact: true,
    });
    const quantity = buyer.getByRole('spinbutton', { name: 'Quantity:', exact: true });
    await expect(toggle.or(quantity).first()).toBeVisible();
    if (await toggle.isVisible()) await toggle.click();
    await buyer
      .getByRole('combobox', { name: /^Product:/ })
      .selectOption({ label: 'Synthetic rice' });
    await startNegotiation(buyer);
    const region = buyer.getByRole('region', { name: 'Offers and deal summaries' });
    await region.getByRole('button', { name: 'Request price offer', exact: true }).click();
    await expect(region.getByRole('status')).toHaveText(
      'Offer ready. Review the terms before accepting.'
    );
    await region.getByRole('button', { name: 'Review deal summary', exact: true }).click();
    const summary = region.getByRole('form', { name: 'Deal summary' });
    await expect(summary).toContainText('Accepting reserves this quantity for up to 30 minutes');
    await summary.getByRole('checkbox', { name: 'I accept the product', exact: false }).check();
    await summary.getByRole('checkbox', { name: 'I understand delivery', exact: false }).check();
    const accepting = buyer.waitForResponse(
      (r) =>
        r.request().method() === 'POST' &&
        /\/offers\/[^/]+\/accept$/.test(new URL(r.url()).pathname)
    );
    await summary.getByRole('button', { name: 'Accept price agreement', exact: true }).click();
    const acceptedResponse = await accepting;
    expect(acceptedResponse.status()).toBe(200);
    const deal = await acceptedResponse.json();
    expect(deal.stock_secured).toBe(true);
    expect(deal.reservation_expires_at).toBeTruthy();
    const article = region.getByRole('article').filter({
      has: buyer.getByRole('heading', { name: 'Price agreement · accepted', exact: true }),
    });
    await expect(article).toContainText('Stock reserved until');
    const adding = buyer.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/commerce/cart/agreements/${deal.id}`)
    );
    await article.getByRole('button', { name: 'Add to cart', exact: true }).click();
    expect((await adding).ok()).toBe(true);
    await buyer.goto('/cart');
    const cart = await (await buyer.request.get('/api/v1/commerce/cart')).json();
    const store = cart.stores.find((s: { store_id: string }) => s.store_id === product.store.id);
    const choice = buyer.getByRole('form', { name: `Checkout options from ${store.store_name}` });
    await choice
      .getByRole('combobox', { name: `Fulfilment for ${store.store_name}`, exact: true })
      .selectOption('pickup');
    await choice
      .getByRole('button', { name: `Review checkout from ${store.store_name}`, exact: true })
      .click();
    await buyer
      .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
      .check();
    const submitting = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/submit')
    );
    await buyer.getByRole('button', { name: 'Create unpaid order', exact: true }).click();
    const order = await (await submitting).json();
    expect(order.stock_secured).toBe(true);
    expect(order.payment_ready).toBe(false);
    await expect(buyer.getByRole('region', { name: 'Item reservations' })).toContainText(
      'Synthetic rice'
    );
    await expect(buyer.getByRole('region', { name: 'Item reservations' })).toContainText(
      'Reserved until'
    );
    expect(
      (
        await buyer.request.post(`/api/v1/commerce/orders/${order.id}/payment`, {
          headers,
          data: { client_id: randomUUID() },
        })
      ).status()
    ).toBe(503);
    await expect(buyer.locator('main')).not.toContainText(deal.id);
    for (const width of [320, 390, 1440]) {
      await buyer.setViewportSize({ width, height: 1000 });
      expect(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
    }
    await buyer.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => buyer.evaluate(() => window.scrollY)).toBe(0);
    await buyer.screenshot({ path: '/tmp/martsplaza-c02-reserved-order.png', fullPage: true });
    await buyer.getByRole('checkbox', { name: 'Cancel this unpaid order', exact: true }).check();
    const cancelling = buyer.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/cancel')
    );
    await buyer.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
    const cancelled = await (await cancelling).json();
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.stock_secured).toBe(false);
    const after = await (
      await page.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
    ).json();
    expect(after.variants.find((v: { id: string }) => v.id === variant.id).reserved_base).toBe(
      variant.reserved_base
    );
    const replay = await buyer.request.post(new URL(acceptedResponse.url()).pathname, {
      headers,
      data: acceptedResponse.request().postDataJSON(),
    });
    expect(replay.status()).toBe(200);
    expect((await replay.json()).stock_secured).toBe(false);
  } finally {
    await buyerContext.close();
    await page.reload();
    await page.getByRole('radio', { name: /^Payment secures stock/ }).check();
    await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Preferences saved.');
  }
});

test('paid order timeline uses ledger-backed preparation and never claims pickup or fund release', async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  await page.context().addCookies(checkoutBuyerCookies);
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = products.find((p: { name: string }) => p.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  await page.goto(`/product/${product.id}`);
  const adding = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  expect((await adding).status()).toBe(200);
  await page.goto('/cart');
  const choice = page.getByRole('form', { name: `Checkout options from ${product.store.name}` });
  await choice
    .getByRole('combobox', { name: `Fulfilment for ${product.store.name}`, exact: true })
    .selectOption('pickup');
  await choice
    .getByRole('button', { name: `Review checkout from ${product.store.name}`, exact: true })
    .click();
  await page
    .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
    .check();
  const submitting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/submit')
  );
  await page.getByRole('button', { name: 'Create unpaid order', exact: true }).click();
  const unpaid = await (await submitting).json();
  expect(unpaid.fulfilment_tracking).toBeNull();
  await expect(page).toHaveURL(`http://127.0.0.1:3011/orders/${unpaid.id}`);
  // Internal isolated fixture supplies synthetic trusted adapter observations;
  // the public payment route remains unavailable and makes no provider call.
  const paid = JSON.parse(fixture('fulfilment').trim().split('\n').at(-1)!);
  fulfilmentOrder = { id: paid.id, reference: paid.reference };
  expect(paid.id).toBe(unpaid.id);
  expect(paid.provider_calls).toBe(0);
  const merchantContext = await browser.newContext();
  try {
    await merchantContext.addCookies(merchantCookies);
    const merchant = await merchantContext.newPage();
    await merchant.goto('/seller/orders');
    await expect(
      merchant.getByRole('heading', { name: 'Order queues', exact: true })
    ).toBeVisible();
    await merchant.getByRole('link').filter({ hasText: paid.reference }).first().click();
    await expect(
      merchant.getByRole('heading', { name: paid.reference, exact: true })
    ).toBeVisible();
    const form = merchant.getByRole('form', { name: 'Check and pack this order' });
    await form
      .getByRole('checkbox', {
        name: 'I checked the ordered products and quantities.',
        exact: true,
      })
      .check();
    await form
      .getByRole('checkbox', { name: 'The goods are packed and ready.', exact: true })
      .check();
    const packing = merchant.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/pack')
    );
    await form.getByRole('button', { name: 'Mark items packed', exact: true }).click();
    const result = await packing;
    expect(result.status()).toBe(200);
    const updated = await result.json();
    expect(updated.tracking.state).toBe('packed');
    expect(updated.tracking.release_clock_started).toBe(false);
    expect(updated.funds_released).toBe(false);
    await expect(merchant.getByRole('status')).toContainText('Fulfilment activity recorded.');
    await expect(merchant.locator('main')).not.toContainText(paid.id);
    for (const width of [320, 390, 1440]) {
      await merchant.setViewportSize({ width, height: 1000 });
      expect(
        await merchant.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      ).toBe(true);
    }
    await merchant.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => merchant.evaluate(() => window.scrollY)).toBe(0);
    await merchant.screenshot({ path: '/tmp/martsplaza-t02-merchant-order.png', fullPage: true });
  } finally {
    await merchantContext.close();
  }
  await page.goto(`/orders/${paid.id}`);
  const timeline = page.getByRole('region', { name: 'Fulfilment timeline' });
  await expect(timeline).toBeVisible();
  await expect(timeline).toContainText('Payment confirmed · preparing');
  await expect(timeline).toContainText('Seller packed your items');
  await expect(timeline).toContainText('Delivery or collection has not been verified');
  await expect(timeline).not.toContainText('Seller recorded dispatch');
  const saved = await (await page.request.get(`/api/v1/commerce/orders/${paid.id}`)).json();
  expect(saved.fulfilment_tracking.pickup_ready_notified).toBe(false);
  expect(saved.fulfilment_tracking.collection_deadline).toBeNull();
  expect(saved.fulfilment_tracking.release_clock_started).toBe(false);
  await expect(page.locator('main')).not.toContainText(paid.id);
  await expect(page.locator('main')).not.toContainText('Payment deadline:');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.screenshot({ path: '/tmp/martsplaza-t02-preparing-order.png', fullPage: true });
});

test('pickup notice starts the real collection window and a private buyer code verifies physical handover', async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  expect(fulfilmentOrder).not.toBeNull();
  const order = fulfilmentOrder!;
  await page.context().addCookies(checkoutBuyerCookies);
  const merchantContext = await browser.newContext();
  try {
    await merchantContext.addCookies(merchantCookies);
    const merchant = await merchantContext.newPage();
    await merchant.goto(`/seller/orders/${order.id}`);
    const ready = merchant.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/ready')
    );
    await merchant.getByRole('button', { name: 'Mark ready for collection', exact: true }).click();
    expect((await ready).status()).toBe(200);
    await expect(
      merchant.getByRole('region', { name: 'Pickup and handover actions' })
    ).toContainText('The collection clock has not started');
    await page.goto(`/orders/${order.id}`);
    const before = (await (await page.request.get(`/api/v1/commerce/orders/${order.id}`)).json())
      .fulfilment_tracking;
    expect(before.ready_notice_pending).toBe(true);
    expect(before.pickup_ready_notified).toBe(false);
    expect(before.collection_deadline).toBeNull();
    expect(before.release_clock_started).toBe(false);
    const notice = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/notice')
    );
    await page
      .getByRole('button', { name: 'I have seen the collection notice', exact: true })
      .click();
    const noticeResponse = await notice;
    expect(noticeResponse.status()).toBe(200);
    const noticed = (await noticeResponse.json()).tracking;
    expect(noticed.pickup_ready_notified).toBe(true);
    expect(noticed.collection_deadline).toBeTruthy();
    expect(noticed.release_clock_started).toBe(false);
    await expect(page.getByRole('region', { name: 'Your fulfilment actions' })).toContainText(
      'Collect by:'
    );
    const owner = (await (await merchant.request.get('/api/v1/store/store')).json()).data;
    const ownerCSRF = (await (await merchant.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    const ownerHeaders = { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': ownerCSRF };
    expect(
      (
        await merchant.request.patch(`/api/v1/store/update/${owner.id}`, {
          headers: ownerHeaders,
          data: {
            business_hours: {
              mon: null,
              tue: null,
              wed: null,
              thu: null,
              fri: null,
              sat: null,
              sun: null,
            },
          },
        })
      ).status()
    ).toBe(200);
    await page.reload();
    await expect(page.getByText(/Pickup is currently closed/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Get handover code', exact: true })).toHaveCount(
      0
    );
    const closed = (await (await page.request.get(`/api/v1/commerce/orders/${order.id}`)).json())
      .fulfilment_tracking;
    expect(closed.pickup_hours.state).toBe('closed');
    expect(closed.release_clock_started).toBe(false);
    const buyerCSRF = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    expect(
      (
        await page.request.post(`/api/v1/commerce/fulfilments/buyer/${order.id}/code`, {
          headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': buyerCSRF },
          data: { client_id: randomUUID(), expected_revision: closed.lifecycle_revision },
        })
      ).status()
    ).toBe(409);
    expect(
      (
        await merchant.request.patch(`/api/v1/store/update/${owner.id}`, {
          headers: ownerHeaders,
          data: { business_hours: owner.business_hours },
        })
      ).status()
    ).toBe(200);
    await page.reload();
    await merchant.reload();
    await page.bringToFront();
    const issuance = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/code')
    );
    await page.getByRole('button', { name: 'Get handover code', exact: true }).click();
    const issued = await issuance;
    expect(issued.status()).toBe(200);
    const secret = await issued.json();
    expect(/^\d{8}$/.test(secret.code)).toBe(true);
    const code = page.getByLabel('Your handover code', { exact: true });
    expect((await code.innerText()) === `${secret.code.slice(0, 4)} ${secret.code.slice(4)}`).toBe(
      true
    );
    await expect(page.getByRole('region', { name: 'Private handover code' })).toContainText(
      'Share this only as all the ordered goods are physically handed to you.'
    );
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
    }
    await page.getByRole('button', { name: 'Hide handover code', exact: true }).click();
    await expect(page.getByLabel('Your handover code', { exact: true })).toHaveCount(0);
    const dto = await (await page.request.get(`/api/v1/commerce/orders/${order.id}`)).json();
    expect(JSON.stringify(dto).includes(secret.code)).toBe(false);
    expect(dto.fulfilment_tracking.handover_verified).toBe(false);
    await merchant.bringToFront();
    await merchant.reload();
    const handover = merchant.getByRole('form', { name: 'Verify physical handover' });
    await handover
      .getByLabel('Buyer handover code', { exact: true })
      .fill(secret.code === '00000000' ? '11111111' : '00000000');
    await handover
      .getByRole('checkbox', {
        name: 'I am physically handing all the ordered goods to the buyer.',
        exact: true,
      })
      .check();
    const invalidCode = merchant.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/handover')
    );
    await handover.getByRole('button', { name: 'Verify handover', exact: true }).click();
    expect((await invalidCode).status()).toBe(400);
    await expect(
      merchant.getByRole('region', { name: 'Pickup and handover actions' }).getByRole('alert')
    ).toBeVisible();
    const afterInvalid = await (
      await merchant.request.get(`/api/v1/commerce/fulfilments/merchant/${order.id}`)
    ).json();
    expect(afterInvalid.tracking.handover_verified).toBe(false);
    await handover.getByLabel('Buyer handover code', { exact: true }).fill(secret.code);
    const verifying = merchant.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/handover')
    );
    await handover.getByRole('button', { name: 'Verify handover', exact: true }).click();
    const verified = await verifying;
    expect(verified.status()).toBe(200);
    const result = await verified.json();
    expect(result.tracking.handover_verified).toBe(true);
    expect(result.tracking.release_clock_started).toBe(true);
    expect(result.tracking.confirmation_due_at).toBeTruthy();
    expect(result.funds_released).toBe(false);
    await expect(
      merchant.getByRole('region', { name: 'Pickup and handover actions' })
    ).toContainText('Physical handover verified');
    await expect(merchant.getByRole('form', { name: 'Verify physical handover' })).toHaveCount(0);
    expect((await merchant.locator('main').innerText()).includes(secret.code)).toBe(false);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Your fulfilment actions' })).toContainText(
      'Physical handover verified'
    );
    await expect(page.getByRole('region', { name: 'Your fulfilment actions' })).toContainText(
      'Product quality, disputes and payment release are separate.'
    );
    await expect(page.getByRole('region', { name: 'Fulfilment timeline' })).toContainText(
      'Buyer acknowledged collection notice'
    );
    await expect(page.getByRole('button', { name: 'Get handover code', exact: true })).toHaveCount(
      0
    );
    await expect(page.locator('main')).not.toContainText(order.id);
    await page.screenshot({ path: '/tmp/martsplaza-t02-verified-handover.png', fullPage: true });
    const proceedsBefore = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    const receiptRegion = page.getByRole('region', { name: 'Confirm item receipt', exact: true });
    await expect(receiptRegion).toBeVisible();
    await receiptRegion
      .getByRole('checkbox', { name: 'Received Synthetic rice · Premium white · kg', exact: true })
      .check();
    await receiptRegion
      .getByLabel('Quantity received (Synthetic rice · Premium white · kg)', { exact: false })
      .fill('0.25');
    await receiptRegion
      .getByRole('checkbox', {
        name: 'I physically received and checked the selected items, and I am satisfied with those items.',
        exact: true,
      })
      .check();
    const receiptResponse = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/receipt')
    );
    await receiptRegion
      .getByRole('button', { name: 'Confirm selected item receipt', exact: true })
      .click();
    const receiptResult = await receiptResponse;
    expect(receiptResult.status()).toBe(200);
    let receiptData = (await receiptResult.json()).receipt_confirmation;
    expect(receiptData.items[0].confirmed_quantity).toBe('0.25');
    expect(receiptData.items[0].remaining_quantity).toBe('0.25');
    await expect(receiptRegion).toContainText('Already confirmed: 0.25 kg');
    await receiptRegion
      .getByRole('checkbox', { name: 'Received Synthetic rice · Premium white · kg', exact: true })
      .check();
    await expect(
      receiptRegion.getByLabel('Quantity received (Synthetic rice · Premium white · kg)', {
        exact: false,
      })
    ).toHaveValue('0.25');
    await receiptRegion
      .getByRole('checkbox', {
        name: 'I physically received and checked the selected items, and I am satisfied with those items.',
        exact: true,
      })
      .check();
    const remainingReceipt = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/receipt')
    );
    await receiptRegion
      .getByRole('button', { name: 'Confirm selected item receipt', exact: true })
      .click();
    const remainingResult = await remainingReceipt;
    expect(remainingResult.status()).toBe(200);
    receiptData = (await remainingResult.json()).receipt_confirmation;
    expect(receiptData.release_enabled).toBe(false);
    expect(
      receiptData.items.every(
        (item: { remaining_quantity: string }) => item.remaining_quantity === '0'
      )
    ).toBe(true);
    await expect(receiptRegion).toContainText('Receipt has been recorded for all items.');
    await expect(receiptRegion).toContainText('Payment release remains pending');
    const proceedsAfter = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    expect(proceedsAfter.held_minor).toBe(proceedsBefore.held_minor);
    expect(proceedsAfter.available_minor).toBe(proceedsBefore.available_minor);
    expect(proceedsAfter.withdrawals_enabled).toBe(false);
    await page.reload();
    await expect(
      page.getByRole('region', { name: 'Confirm item receipt', exact: true })
    ).toContainText('Receipt has been recorded for all items.');
    await page.screenshot({ path: '/tmp/martsplaza-t03-receipt-confirmed.png', fullPage: true });
    // A private isolated fixture records trusted synthetic provider facts; no public bypass.
    const release = JSON.parse(fixture('release').trim().split('\n').at(-1)!);
    expect(release.recorded).toBe(true);
    expect(release.provider_calls).toBe(0);
    await page.reload();
    await expect(receiptRegion).toContainText('Payment release recorded');
    await expect(receiptRegion).toContainText('Bank payout is separate.');
    const releasedOrder = await (
      await page.request.get(`/api/v1/commerce/orders/${order.id}`)
    ).json();
    expect(
      releasedOrder.receipt_confirmation.items.every(
        (item: { released_quantity: string; quantity: string }) =>
          item.released_quantity === item.quantity
      )
    ).toBe(true);
    const releasedMerchant = await (
      await merchant.request.get(`/api/v1/commerce/fulfilments/merchant/${order.id}`)
    ).json();
    expect(releasedMerchant.funds_released).toBe(true);
    const releasedProceeds = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    expect(BigInt(releasedProceeds.available_minor)).toBeGreaterThan(
      BigInt(proceedsAfter.available_minor)
    );
    expect(BigInt(releasedProceeds.held_minor)).toBeLessThan(BigInt(proceedsAfter.held_minor));
    expect(releasedProceeds.withdrawals_enabled).toBe(false);
    await page.screenshot({ path: '/tmp/martsplaza-t03-release-recorded.png', fullPage: true });
    expect(JSON.parse(fixture('payout').trim().split('\n').at(-1)!).provider_calls).toBe(0);
    await merchant.goto('/seller/proceeds');
    await expect(
      merchant.getByRole('heading', { name: 'Your payouts', exact: true })
    ).toBeVisible();
    await expect(
      merchant.getByRole('button', { name: 'Request payout', exact: true })
    ).toBeDisabled();
    await expect(merchant.getByRole('region', { name: 'Payout availability' })).toContainText(
      'Identity and bank verification are not available yet'
    );
    const payoutHistory = merchant.getByRole('region', { name: 'Payout history', exact: true });
    await expect(payoutHistory.getByRole('article')).toHaveCount(20);
    await payoutHistory.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(payoutHistory.getByRole('article')).toHaveCount(1);
    await expect(payoutHistory).toContainText('Page 2');
    await payoutHistory.getByRole('button', { name: 'Previous', exact: true }).click();
    await expect(payoutHistory.getByRole('article')).toHaveCount(20);
    const payoutRows = await (await merchant.request.get('/api/v1/commerce/payouts')).json();
    expect(payoutRows.total).toBe(21);
    await expect(payoutHistory).toContainText(payoutRows.items[0].reference);
    await expect(merchant.locator('main')).not.toContainText(payoutRows.items[0].id);
    await expect(merchant.locator('main')).not.toContainText('synthetic-browser-beneficiary');
    const csrf = await (await merchant.request.get('/api/v1/auth/csrf')).json();
    const deniedPayout = await merchant.request.post('/api/v1/commerce/payouts', {
      headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf.csrf_token },
      data: { client_id: randomUUID(), amount_minor: 1000 },
    });
    expect(deniedPayout.status()).toBe(503);
    expect((await (await merchant.request.get('/api/v1/commerce/payouts')).json()).total).toBe(21);
    for (const width of [320, 390, 1440]) {
      await merchant.setViewportSize({ width, height: 1000 });
      expect(
        await merchant.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      ).toBe(true);
    }
    await merchant.screenshot({ path: '/tmp/martsplaza-t03-proceeds.png', fullPage: true });
    await merchant.route('**/api/v1/commerce/proceeds', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Synthetic outage' }),
      })
    );
    await merchant.reload();
    await expect(
      merchant.getByRole('alert').filter({ hasText: 'Proceeds could not be loaded' })
    ).toBeVisible();
    await expect(merchant.getByLabel('Store proceeds balances', { exact: true })).toHaveCount(0);
  } finally {
    await merchantContext.close();
  }
});

test('paid item cancellation holds exact quantities, checks remaining packing and retries without a refund claim', async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.discovery.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = products.find((p: { name: string }) => p.name === 'Synthetic rice');
  await page.goto(`/product/${product.id}`);
  const adding = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  expect((await adding).status()).toBe(200);
  await page.goto('/cart');
  const choice = page.getByRole('form', { name: `Checkout options from ${product.store.name}` });
  await choice
    .getByRole('combobox', { name: `Fulfilment for ${product.store.name}`, exact: true })
    .selectOption('pickup');
  await choice
    .getByRole('button', { name: `Review checkout from ${product.store.name}`, exact: true })
    .click();
  await page
    .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
    .check();
  const submitting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/submit')
  );
  await page.getByRole('button', { name: 'Create unpaid order', exact: true }).click();
  const unpaid = await (await submitting).json();
  const paid = JSON.parse(fixture('fulfilment').trim().split('\n').at(-1)!);
  expect(paid.id).toBe(unpaid.id);
  expect(paid.provider_calls).toBe(0);
  const paidRead = await (await page.request.get(`/api/v1/commerce/orders/${paid.id}`)).json();
  const forbiddenCommand = {
    client_id: randomUUID(),
    mode: 'cancel_now',
    reason: 'Synthetic forbidden request',
    items: [{ item_id: paidRead.receipt_confirmation.items[0].id, quantity: '0.25' }],
  };
  expect(
    (
      await page.request.post(`/api/v1/commerce/orders/${paid.id}/cancellations`, {
        data: forbiddenCommand,
      })
    ).status()
  ).toBe(403);
  await page.goto('/orders');
  const orderCard = page.getByRole('article').filter({ hasText: paid.reference });
  await expect(orderCard).toContainText('In progress');
  await expect(orderCard).not.toContainText('Completed');
  await page.goto(`/orders/${paid.id}`);
  const form = page.getByRole('region', { name: 'Cancel paid items', exact: true });
  await form.getByRole('checkbox').first().check();
  await form.getByLabel(/^Quantity to cancel/).fill('0.25');
  await form
    .getByLabel('Reason for cancellation', { exact: true })
    .fill('Synthetic cancellation review');
  await form.getByRole('checkbox', { name: /^I have reviewed these quantities/ }).check();
  const commands: unknown[] = [];
  await page.route(`**/api/v1/commerce/orders/${paid.id}/cancellations`, async (route) => {
    commands.push(route.request().postDataJSON());
    if (commands.length === 1) {
      const response = await route.fetch();
      expect(response.status()).toBe(201);
      await route.abort('failed');
    } else await route.continue();
  });
  await form.getByRole('button', { name: 'Let the seller respond', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'The result is not confirmed.' })
  ).toBeVisible();
  await expect(form.getByLabel(/^Quantity to cancel/)).toBeDisabled();
  const replay = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith(`/orders/${paid.id}/cancellations`)
  );
  await page.getByRole('button', { name: 'Retry same cancellation choice', exact: true }).click();
  const order = await (await replay).json();
  expect(commands).toHaveLength(2);
  expect(commands[0]).toEqual(commands[1]);
  const summary = order.fulfilment_tracking.cancellation_summary;
  expect(summary.requests).toHaveLength(1);
  expect(summary.requests[0].items[0].quantity).toBe('0.25');
  expect(summary.requests[0].state).toBe('waiting_for_seller');
  expect(summary.dispatch_paused).toBe(true);
  const status = page.getByRole('region', { name: 'Item cancellation requests', exact: true });
  await expect(status).toContainText('Waiting for the seller');
  await expect(status).toContainText('No refund has been sent.');
  const merchantContext = await browser.newContext();
  try {
    const merchant = await merchantContext.newPage();
    await merchant.goto('/login');
    await merchant.getByLabel('Email address', { exact: true }).fill(accounts.merchant.email);
    await merchant.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await merchant.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(merchant).toHaveURL(/\/seller$/);
    const balanceBefore = await merchant.request.get('/api/v1/commerce/proceeds');
    expect(balanceBefore.status()).toBe(200);
    const before = await balanceBefore.json();
    await merchant.goto(`/seller/orders/${paid.id}`);
    await expect(
      merchant.getByRole('region', { name: 'Item cancellation requests', exact: true })
    ).toContainText('Synthetic cancellation review');
    await expect(
      merchant.getByRole('button', { name: 'Mark items packed', exact: true })
    ).toBeVisible();
    const csrf = (await (await merchant.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    const blocked = await merchant.request.post(
      `/api/v1/commerce/fulfilments/merchant/${paid.id}/pack`,
      {
        headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
        data: {
          client_id: randomUUID(),
          expected_revision: 0,
          selection_checked: true,
          packed: true,
        },
      }
    );
    expect(blocked.status()).toBe(409);
    expect((await blocked.json()).detail).toContain('Review the current eligible item quantities');
    const packing = merchant.getByRole('form', { name: 'Check and pack this order', exact: true });
    await expect(
      packing.getByRole('list', { name: 'Eligible packing quantities', exact: true })
    ).toContainText('0.25 kg eligible to pack');
    await packing
      .getByRole('checkbox', { name: /I checked the ordered products and quantities/ })
      .check();
    await packing
      .getByRole('checkbox', { name: 'The goods are packed and ready.', exact: true })
      .check();
    const packedRemaining = merchant.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith(`/merchant/${paid.id}/pack`)
    );
    await packing.getByRole('button', { name: 'Mark items packed', exact: true }).click();
    expect((await packedRemaining).status()).toBe(200);
    expect(
      (
        await merchant.request.post(`/api/v1/commerce/orders/${paid.id}/cancellations`, {
          headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
          data: forbiddenCommand,
        })
      ).status()
    ).toBe(404);
    const ending = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/cancel-now')
    );
    await page.getByRole('button', { name: 'Cancel these items now', exact: true }).click();
    const ended = await (await ending).json();
    expect(ended.fulfilment_tracking.cancellation_summary.requests[0].state).toBe('refund_pending');
    await expect(status).toContainText('Cancellation recorded · refund pending');
    expect(ended.status).toBe('paid');
    expect(ended.fulfilment_tracking.refund_execution_pending).toBe(true);
    expect(ended.fulfilment_tracking.cancellation_summary.requests[0].refund_completed).toBe(false);
    const balanceAfter = await merchant.request.get('/api/v1/commerce/proceeds');
    expect(balanceAfter.status()).toBe(200);
    const after = await balanceAfter.json();
    expect(after).toEqual(before);
  } finally {
    await merchantContext.close();
  }
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
});

test('paid revised price, refunds, stock restoration and verified review/photo retries', async ({
  page,
  browser,
}) => {
  test.setTimeout(240000);
  async function signIn(target: Page, email: string) {
    await target.goto('/login');
    await target.getByLabel('Email address', { exact: true }).fill(email);
    await target.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await target.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(target).toHaveURL(
      email === accounts.merchant.email ? /\/seller$/ : 'http://127.0.0.1:3011/'
    );
  }
  async function post(target: Page, path: string, body: object) {
    const csrf = await (await target.request.get('/api/v1/auth/csrf')).json();
    const response = await target.request.post(path, {
      headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf.csrf_token },
      data: body,
    });
    expect(response.ok(), `POST ${path}: ${response.status()}`).toBe(true);
    return response.json();
  }
  await signIn(page, accounts.discovery.email);
  const products = (await (await page.request.get('/api/v1/catalog/products')).json()).items;
  const product = products.find((item: { name: string }) => item.name === 'Synthetic rice');
  expect(product).toBeTruthy();
  await page.goto(`/product/${product.id}`);
  const adding = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  expect((await adding).status()).toBe(200);
  await page.goto('/cart');
  const choice = page.getByRole('form', { name: `Checkout options from ${product.store.name}` });
  await choice
    .getByRole('combobox', { name: `Fulfilment for ${product.store.name}`, exact: true })
    .selectOption('pickup');
  await choice
    .getByRole('button', { name: `Review checkout from ${product.store.name}`, exact: true })
    .click();
  await page
    .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
    .check();
  const submitting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/submit')
  );
  await page.getByRole('button', { name: 'Create unpaid order', exact: true }).click();
  const unpaid = await (await submitting).json();
  const paid = JSON.parse(fixture('fulfilment').trim().split('\n').at(-1)!);
  expect(paid.id).toBe(unpaid.id);
  expect(paid.provider_calls).toBe(0);
  const orderPath = `/api/v1/commerce/orders/${paid.id}`;
  const original = await (await page.request.get(orderPath)).json();
  const originalDeadline = original.fulfilment_tracking.action_due_at;
  expect(originalDeadline).toBeTruthy();
  await page.goto(`/orders/${paid.id}`);
  const cancellation = page.getByRole('region', { name: 'Cancel paid items', exact: true });
  await cancellation.getByRole('checkbox').first().check();
  await cancellation.getByLabel(/^Quantity to cancel/).fill('0.25');
  await cancellation
    .getByLabel('Reason for cancellation', { exact: true })
    .fill('Synthetic price retention review');
  await cancellation.getByRole('checkbox', { name: /^I have reviewed these quantities/ }).check();
  const waiting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith(`/orders/${paid.id}/cancellations`)
  );
  await cancellation.getByRole('button', { name: 'Let the seller respond', exact: true }).click();
  const waitingOrder = await (await waiting).json();
  const request = waitingOrder.fulfilment_tracking.cancellation_summary.requests[0];
  const line = request.items[0];
  const newPrice = Math.floor(line.original_paid_total_minor * 0.8);
  expect(newPrice).toBeLessThan(line.original_paid_total_minor);
  const merchantContext = await browser.newContext();
  const foreignContext = await browser.newContext();
  const supportContext = await browser.newContext();
  try {
    const merchant = await merchantContext.newPage();
    await signIn(merchant, accounts.merchant.email);
    const proceedsBefore = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    const catalogBefore = await (
      await merchant.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
    ).json();
    await merchant.goto(`/seller/orders/${paid.id}`);
    const merchantDeal = merchant.getByRole('region', { name: 'Revised price deal', exact: true });
    await merchantDeal.getByLabel(/^Revised goods total for/).fill((newPrice / 100).toFixed(2));
    const proposalResponse = merchant.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/revised-deals')
    );
    await merchantDeal
      .getByRole('button', { name: 'Send revised price proposal', exact: true })
      .click();
    const proposal = await (await proposalResponse).json();
    expect(proposal.items[0].quantity).toBe(line.original_quantity);
    expect(proposal.items[0].new_paid_total_minor).toBe(newPrice);
    expect(proposal.items[0].refund_due_minor).toBe(line.original_paid_total_minor - newPrice);
    expect(proposal.delivery_unchanged).toBe(true);
    expect(proposal.additional_refund_fees_minor).toBeNull();
    await page.reload();
    const buyerDeal = page.getByRole('region', { name: 'Revised price deal', exact: true });
    await expect(buyerDeal).toContainText(`Full original quantity: ${line.original_quantity}`);
    await expect(buyerDeal).toContainText('Goods refund due:');
    await expect(buyerDeal).toContainText('original preparation deadline do not restart');
    await buyerDeal
      .getByRole('checkbox', { name: /^I accept the displayed revised prices/ })
      .check();
    const commands: unknown[] = [];
    const acceptPath = `${orderPath}/cancellations/${request.id}/revised-deals/${proposal.id}/accept`;
    await page.route(`**${acceptPath}`, async (route) => {
      commands.push(route.request().postDataJSON());
      if (commands.length === 1) {
        const committed = await route.fetch();
        expect(committed.status()).toBe(200);
        await route.abort('failed');
      } else await route.continue();
    });
    await buyerDeal.getByRole('button', { name: 'Accept revised price', exact: true }).click();
    await expect(buyerDeal.getByRole('alert')).toContainText('The result is not confirmed.');
    await expect(buyerDeal.getByRole('checkbox')).toBeDisabled();
    const replay = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith(acceptPath)
    );
    await buyerDeal
      .getByRole('button', { name: 'Retry same revised deal request', exact: true })
      .click();
    const acceptance = await (await replay).json();
    expect(commands).toHaveLength(2);
    expect(commands[0]).toEqual(commands[1]);
    expect(acceptance.state).toBe('deal_accepted');
    expect(acceptance.refund_execution_pending).toBe(true);
    expect(acceptance.refund_completed).toBe(false);
    await expect(
      buyerDeal.getByRole('heading', { name: 'Revised price accepted', exact: true })
    ).toBeVisible();
    const acceptedOrder = await (await page.request.get(orderPath)).json();
    expect(acceptedOrder.fulfilment_tracking.cancellation_summary.requests[0].state).toBe(
      'deal_accepted'
    );
    expect(acceptedOrder.fulfilment_tracking.cancellation_summary.dispatch_paused).toBe(false);
    expect(acceptedOrder.fulfilment_tracking.action_due_at).toBe(originalDeadline);
    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      proceedsBefore
    );
    const catalogAfter = await (
      await merchant.request.get(`/api/v1/catalog/merchant/products/${product.id}`)
    ).json();
    expect(
      catalogAfter.variants.map((v: { on_hand_base: string; reserved_base: string }) => [
        v.on_hand_base,
        v.reserved_base,
      ])
    ).toEqual(
      catalogBefore.variants.map((v: { on_hand_base: string; reserved_base: string }) => [
        v.on_hand_base,
        v.reserved_base,
      ])
    );

    await merchant.reload();
    await expect(
      merchant.getByRole('button', { name: 'Mark items packed', exact: true })
    ).toBeVisible();
    const prefix = `/api/v1/commerce/fulfilments`;
    await post(merchant, `${prefix}/merchant/${paid.id}/pack`, {
      client_id: randomUUID(),
      expected_revision: acceptedOrder.fulfilment_tracking.revision,
      selection_checked: true,
      packed: true,
    });
    let tracking = (await (await page.request.get(orderPath)).json()).fulfilment_tracking;
    await post(merchant, `${prefix}/merchant/${paid.id}/ready`, {
      client_id: randomUUID(),
      expected_revision: tracking.lifecycle_revision,
    });
    tracking = (await (await page.request.get(orderPath)).json()).fulfilment_tracking;
    await post(page, `${prefix}/buyer/${paid.id}/notice`, {
      client_id: randomUUID(),
      expected_revision: tracking.lifecycle_revision,
    });
    tracking = (await (await page.request.get(orderPath)).json()).fulfilment_tracking;
    const secret = await post(page, `${prefix}/buyer/${paid.id}/code`, {
      client_id: randomUUID(),
      expected_revision: tracking.lifecycle_revision,
    });
    expect(secret.code).toMatch(/^\d{8}$/);
    tracking = (await (await page.request.get(orderPath)).json()).fulfilment_tracking;
    await post(merchant, `${prefix}/merchant/${paid.id}/handover`, {
      client_id: randomUUID(),
      expected_revision: tracking.lifecycle_revision,
      code: secret.code,
    });
    await page.reload();
    const reporting = page.getByRole('region', { name: 'Report an item problem', exact: true });
    await reporting.getByRole('checkbox').first().check();
    await reporting.getByLabel(/^Affected quantity/).fill('0.25');
    await reporting
      .getByRole('combobox', { name: 'What happened?', exact: true })
      .selectOption({ label: 'Incorrect item' });
    const privateDetail = 'Synthetic private wrong item evidence, for this dispute only';
    await reporting.getByLabel('Tell us what happened', { exact: true }).fill(privateDetail);
    await reporting.getByRole('checkbox', { name: /^I want to open a formal dispute/ }).check();
    const opening = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith(`/orders/${paid.id}/disputes`)
    );
    await reporting.getByRole('button', { name: 'Open item dispute', exact: true }).click();
    const openedResponse = await opening;
    expect(openedResponse.status()).toBe(201);
    const opened = await openedResponse.json();
    expect(opened.items[0].quantity).toBe('0.25');
    expect(opened.state).toBe('open');
    const casePath = `${orderPath}/disputes/${opened.id}`;
    const proceedsDisputed = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    const hold = BigInt(proceedsDisputed.disputed_minor) - BigInt(proceedsBefore.disputed_minor);
    expect(hold > BigInt(0)).toBe(true);
    expect(BigInt(proceedsBefore.held_minor) - BigInt(proceedsDisputed.held_minor)).toBe(hold);
    expect(proceedsDisputed.processing_minor).toBe(proceedsBefore.processing_minor);
    expect(proceedsDisputed.available_minor).toBe(proceedsBefore.available_minor);
    const afterDispute = await (await page.request.get(orderPath)).json();
    expect(afterDispute.receipt_confirmation.items[0].remaining_quantity).toBe('0.25');
    await merchant.reload();
    const discussion = merchant.getByRole('region', {
      name: 'Focused dispute discussion',
      exact: true,
    });
    await expect(discussion).toContainText(privateDetail);
    const reply = 'Synthetic merchant private case statement';
    await discussion.getByLabel('Case statement', { exact: true }).fill(reply);
    const replying = merchant.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/disputes/${opened.id}/statements`)
    );
    await discussion.getByRole('button', { name: 'Send case statement', exact: true }).click();
    expect((await replying).status()).toBe(201);
    await page.reload();
    const buyerDiscussion = page.getByRole('region', {
      name: 'Focused dispute discussion',
      exact: true,
    });
    await expect(buyerDiscussion).toContainText(reply);
    const escalating = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith(`/disputes/${opened.id}/support`)
    );
    await buyerDiscussion
      .getByRole('button', { name: 'Request platform support', exact: true })
      .click();
    const escalated = await (await escalating).json();
    expect(escalated.state).toBe('awaiting_support');
    expect(escalated.escalation_due_at).toBe(opened.escalation_due_at);
    await expect(buyerDiscussion).toContainText('No release or refund decision has been made.');
    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      proceedsDisputed
    );
    const relationship = await post(page, '/api/v1/conversations', { store_id: product.store.id });
    const ordinary = await (
      await page.request.get(`/api/v1/conversations/${relationship.id}`)
    ).json();
    expect(
      ordinary.messages.some(
        (message: { text: string }) =>
          message.text.includes(privateDetail) || message.text.includes(reply)
      )
    ).toBe(false);
    await page.goto(`/messages?conversation_id=${relationship.id}`);
    await expect(
      page
        .getByRole('complementary', { name: 'Linked item disputes', exact: true })
        .getByRole('link', { name: `${opened.reference} · Order ${paid.reference}`, exact: true })
    ).toHaveAttribute('href', `/orders/${paid.id}#dispute-${opened.id}`);
    const foreign = await foreignContext.newPage();
    // The security journey deliberately suspends accounts.buyer. Use an active
    // unrelated buyer to test case isolation without undoing suspension.
    await signIn(foreign, accounts.navigation.email);
    expect((await foreign.request.get(casePath)).status()).toBe(404);
    const secondCase = await post(page, `${orderPath}/disputes`, {
      client_id: randomUUID(),
      reason: 'damaged',
      detail: 'Synthetic second distinct affected quantity with damaged packaging',
      items: [{ item_id: opened.items[0].item_id, quantity: '0.1' }],
    });
    expect(secondCase.id).not.toBe(opened.id);
    expect(secondCase.items[0].quantity).toBe('0.1');
    await page.goto(`/orders/${paid.id}`);
    const cases = page.getByRole('region', { name: 'Item disputes', exact: true });
    const focused = page.getByRole('region', { name: 'Focused dispute discussion', exact: true });
    await cases.getByRole('button', { name: `Open case ${opened.reference}`, exact: true }).click();
    await expect(
      focused.getByRole('heading', { name: `Case ${opened.reference}`, exact: true })
    ).toBeVisible();
    const photoPanel = focused.getByRole('region', {
      name: 'Private case photo evidence',
      exact: true,
    });
    const originalPhoto = Buffer.concat([
      readFileSync(resolve(process.cwd(), 'e2e/fixtures/product.png')),
      Buffer.alloc(70000, 7),
    ]);
    const photoBalanceBefore = await (
      await merchant.request.get('/api/v1/commerce/proceeds')
    ).json();
    const photoAttempts: { url: string; digest: string }[] = [];
    let committedPhoto: { id: string } | null = null;
    let lostPhotoResponse = false;
    await page.route(`**/orders/${paid.id}/disputes/${opened.id}/evidence/*`, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      photoAttempts.push({
        url: route.request().url(),
        digest: createHash('sha256').update(route.request().postDataBuffer()!).digest('hex'),
      });
      if (!lostPhotoResponse) {
        const response = await route.fetch();
        expect(response.status()).toBe(201);
        committedPhoto = await response.json();
        lostPhotoResponse = true;
        await route.abort('failed');
      } else await route.continue();
    });
    await photoPanel.getByLabel('Evidence photo', { exact: true }).setInputFiles({
      name: 'private-case-photo.png',
      mimeType: 'image/png',
      buffer: originalPhoto,
    });
    await photoPanel.getByRole('button', { name: 'Upload evidence photo', exact: true }).click();
    await expect(photoPanel).toContainText('The upload result is uncertain.');
    await expect(cases.getByRole('button').first()).toBeDisabled();
    await photoPanel
      .getByRole('button', { name: 'Retry same evidence photo', exact: true })
      .click();
    await expect(photoPanel).toContainText('Evidence photo recorded privately.');
    expect(photoAttempts).toHaveLength(2);
    expect(photoAttempts[0]).toEqual(photoAttempts[1]);
    expect(committedPhoto).not.toBeNull();
    const evidenceId = committedPhoto!.id;
    const evidencePath = `${casePath}/evidence/${evidenceId}`;
    const caseAfterPhoto = await (await page.request.get(casePath)).json();
    expect(caseAfterPhoto.escalation_due_at).toBe(opened.escalation_due_at);
    const attached = caseAfterPhoto.messages.flatMap(
      (entry: { evidence: { id: string }[] }) => entry.evidence
    );
    expect(attached.filter((photo: { id: string }) => photo.id === evidenceId)).toHaveLength(1);
    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      photoBalanceBefore
    );
    const merchantPhoto = await merchant.request.get(evidencePath);
    expect(merchantPhoto.status()).toBe(200);
    expect(merchantPhoto.headers()['content-type']).toBe('image/webp');
    expect(merchantPhoto.headers()['cache-control']).toContain('no-store');
    expect(merchantPhoto.headers()['x-content-type-options']).toBe('nosniff');
    expect(merchantPhoto.headers()['content-security-policy']).toContain('sandbox');
    expect(merchantPhoto.headers()['content-disposition']).toContain('attachment');
    expect((await merchantPhoto.body()).length).toBeLessThan(originalPhoto.length);
    expect((await foreign.request.get(evidencePath)).status()).toBe(404);
    expect(
      (
        await page.request.get(`${orderPath}/disputes/${secondCase.id}/evidence/${evidenceId}`)
      ).status()
    ).toBe(404);
    expect((await page.request.get(`/api/v1/media/public/${evidenceId}/768.webp`)).status()).toBe(
      404
    );
    const evidenceNoCsrf = await page.request.post(`${casePath}/evidence/${randomUUID()}`, {
      headers: { 'Content-Type': 'image/png' },
      data: originalPhoto,
    });
    expect(evidenceNoCsrf.status()).toBe(403);
    const downloadingPhoto = page.waitForEvent('download');
    await focused.getByRole('link', { name: 'Download evidence photo', exact: true }).click();
    const evidenceDownload = await downloadingPhoto;
    expect(evidenceDownload.suggestedFilename()).toBe('case-evidence.webp');
    expect(readFileSync((await evidenceDownload.path())!).equals(await merchantPhoto.body())).toBe(
      true
    );
    const firstDraft = 'Unsent first-case draft stays attached only to the first case';
    const secondDraft = 'Unsent second-case draft belongs only to the second case';
    await focused.getByLabel('Case statement', { exact: true }).fill(firstDraft);
    await cases
      .getByRole('button', { name: `Open case ${secondCase.reference}`, exact: true })
      .click();
    await expect(
      focused.getByRole('heading', { name: `Case ${secondCase.reference}`, exact: true })
    ).toBeVisible();
    await expect(focused.getByLabel('Case statement', { exact: true })).toHaveValue('');
    await focused.getByLabel('Case statement', { exact: true }).fill(secondDraft);
    await cases.getByRole('button', { name: `Open case ${opened.reference}`, exact: true }).click();
    await expect(focused.getByLabel('Case statement', { exact: true })).toHaveValue(firstDraft);
    for (const id of [opened.id, secondCase.id]) {
      const persisted = await (await page.request.get(`${orderPath}/disputes/${id}`)).json();
      expect(
        persisted.messages.some(
          (message: { text: string | null }) =>
            message.text === firstDraft || message.text === secondDraft
        )
      ).toBe(false);
    }
    await page.goto(`/orders/${paid.id}#dispute-${opened.id}`);
    await expect(
      page
        .getByRole('region', { name: 'Focused dispute discussion', exact: true })
        .getByRole('heading', { name: `Case ${opened.reference}`, exact: true })
    ).toBeVisible();
    await merchant.goto(`/seller/orders/${paid.id}#dispute-${opened.id}`);
    const sellerResolution = merchant.getByRole('region', { name: 'Case resolution', exact: true });
    await sellerResolution
      .getByLabel('Proposed outcome', { exact: true })
      .selectOption('return_for_refund');
    const proposingResolution = merchant.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/disputes/${opened.id}/resolutions`)
    );
    await sellerResolution
      .getByRole('button', { name: 'Propose case resolution', exact: true })
      .click();
    const resolutionResponse = await proposingResolution;
    expect(resolutionResponse.status()).toBe(201);
    const initialResolution = await resolutionResponse.json();
    await expect(sellerResolution).toContainText('You cannot accept your own proposal.');
    await page.reload();
    const buyerResolution = page.getByRole('region', { name: 'Case resolution', exact: true });
    await expect(buyerResolution).toContainText('Return affected quantities for a refund');
    await expect(
      buyerResolution.getByRole('button', { name: 'Accept case resolution', exact: true })
    ).toBeDisabled();
    const buyerCase = page.getByRole('region', { name: 'Focused dispute discussion', exact: true });
    await buyerCase
      .getByLabel('Case statement', { exact: true })
      .fill('New material case activity must be reviewed before accepting an earlier proposal.');
    const newActivity = page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/disputes/${opened.id}/statements`)
    );
    await buyerCase.getByRole('button', { name: 'Send case statement', exact: true }).click();
    expect((await newActivity).status()).toBe(201);
    await expect(buyerResolution).toContainText('New case activity needs a fresh proposal');
    await expect(buyerResolution.getByRole('checkbox')).toBeDisabled();
    await merchant.reload();
    await sellerResolution
      .getByLabel('Proposed outcome', { exact: true })
      .selectOption('refund_without_return');
    const replacingResolution = merchant.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/disputes/${opened.id}/resolutions`)
    );
    await sellerResolution
      .getByRole('button', { name: 'Propose a new case resolution', exact: true })
      .click();
    const replacementResolution = await (await replacingResolution).json();
    expect(replacementResolution.id).not.toBe(initialResolution.id);
    await page.reload();
    await expect(buyerResolution).toContainText('Refund affected quantities without a return');
    await buyerResolution.getByRole('checkbox', { name: /^I reviewed this outcome/ }).check();
    const resolutionBalances = await (
      await merchant.request.get('/api/v1/commerce/proceeds')
    ).json();
    const resolutionAttempts: { url: string; body: string | null }[] = [];
    let lostResolutionResponse = false;
    await page.route(
      `**/disputes/${opened.id}/resolutions/${replacementResolution.id}/accept`,
      async (route) => {
        resolutionAttempts.push({ url: route.request().url(), body: route.request().postData() });
        if (!lostResolutionResponse) {
          const response = await route.fetch();
          expect(response.status()).toBe(201);
          expect((await response.json()).state).toBe('agreed_pending_execution');
          lostResolutionResponse = true;
          await route.abort('failed');
        } else await route.continue();
      }
    );
    await buyerResolution
      .getByRole('button', { name: 'Accept case resolution', exact: true })
      .click();
    await expect(buyerResolution).toContainText('The result is uncertain.');
    await buyerResolution
      .getByRole('button', { name: 'Retry same resolution action', exact: true })
      .click();
    await expect(buyerResolution).toContainText('Resolution agreed · processing pending');
    expect(resolutionAttempts).toHaveLength(2);
    expect(resolutionAttempts[0]).toEqual(resolutionAttempts[1]);
    const agreedCase = await (await page.request.get(casePath)).json();
    expect(agreedCase.state).toBe('resolution_agreed');
    expect(agreedCase.escalation_due_at).toBe(opened.escalation_due_at);
    expect(agreedCase.items[0].quantity).toBe('0.25');
    expect(agreedCase.resolution.id).toBe(replacementResolution.id);
    expect(agreedCase.resolution.refund_completed).toBe(false);
    expect(agreedCase.resolution.funds_released).toBe(false);
    expect(agreedCase.resolution.refund_quote_available).toBe(false);
    expect(agreedCase.return_readiness.outcome_ready).toBe(true);
    expect(agreedCase.return_readiness.items[0].quantity).toBe('0.25');
    expect(agreedCase.return_readiness.items[0].seller_confirmation_due_at).toBeNull();
    expect(agreedCase.return_readiness.bank_form_available).toBe(false);
    const returnProgress = page.getByRole('region', {
      name: 'Return and refund progress',
      exact: true,
    });
    await expect(returnProgress).toContainText('Return waived · refund processing pending');
    await expect(returnProgress).toContainText(
      'No refund, release of funds or stock restoration is confirmed'
    );

    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      resolutionBalances
    );
    expect(
      (await (await page.request.get(`${orderPath}/disputes/${secondCase.id}`)).json()).state
    ).toBe('open');
    await merchant.reload();
    await expect(sellerResolution).toContainText('Resolution agreed · processing pending');
    await expect(
      sellerResolution.getByRole('button', { name: 'Propose a new case resolution', exact: true })
    ).toHaveCount(0);
    expect(
      (
        await page.request.post(`${casePath}/resolutions`, {
          data: { client_id: randomUUID(), outcome: 'keep_without_refund' },
        })
      ).status()
    ).toBe(403);
    const support = await supportContext.newPage();
    const humanFact =
      await test.step('Staff decision, stale evidence confirmation, response loss and read outage recovery', async () => {
        fixture('support-case', secondCase.id);
        await signIn(support, accounts.returning.email);
        await support.goto('/support');
        const enrollmentResponse = support.waitForResponse(
          (r) => r.url().endsWith('/support/mfa/enroll') && r.request().method() === 'POST'
        );
        await support
          .getByRole('button', { name: 'Begin authenticator setup', exact: true })
          .click();
        const setup = await (await enrollmentResponse).json();
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const bits = [...(setup.secret as string)]
          .map((char) => alphabet.indexOf(char).toString(2).padStart(5, '0'))
          .join('');
        const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
        const counter = Buffer.alloc(8);
        counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
        const digest = createHmac('sha1', key).update(counter).digest();
        const otp = ((digest.readUInt32BE(digest[digest.length - 1] & 15) & 0x7fffffff) % 1000000)
          .toString()
          .padStart(6, '0');
        await support.getByLabel('Authenticator code', { exact: true }).fill(otp);
        await support.getByRole('button', { name: 'Verify support access', exact: true }).click();
        await support
          .getByRole('button', { name: `Open case ${secondCase.reference}`, exact: true })
          .click();
        const decisionForm = support.getByRole('form', {
          name: 'Record support decision',
          exact: true,
        });
        await decisionForm.getByRole('combobox').selectOption('keep_without_refund');
        await decisionForm
          .getByLabel('Decision rationale', { exact: true })
          .fill('Synthetic human reviewed the relevant case evidence and context');
        await decisionForm.getByRole('checkbox').check();
        await post(page, `${orderPath}/disputes/${secondCase.id}/statements`, {
          client_id: randomUUID(),
          text: 'Synthetic clarification supplied before the support decision.',
        });
        await support.getByRole('button', { name: 'Refresh case', exact: true }).click();
        await expect(support.getByRole('region', { name: 'Support case detail' })).toContainText(
          'Synthetic clarification supplied before the support decision.'
        );
        await expect(decisionForm.getByRole('checkbox')).not.toBeChecked();
        await expect(
          decisionForm.getByRole('button', { name: 'Record decision', exact: true })
        ).toBeDisabled();
        await decisionForm.getByRole('checkbox').check();
        const staffCommands: object[] = [];
        let staffResponseLost = false;
        await support.route(`**/support/cases/${secondCase.id}/decisions`, async (route) => {
          staffCommands.push(route.request().postDataJSON());
          if (!staffResponseLost) {
            staffResponseLost = true;
            expect((await route.fetch()).status()).toBe(201);
            await route.abort('failed');
          } else await route.continue();
        });
        await decisionForm.getByRole('button', { name: 'Record decision', exact: true }).click();
        await expect(decisionForm.getByLabel('Decision rationale', { exact: true })).toBeDisabled();
        let caseReadUnavailable = true;
        await support.route(`**/support/cases/${secondCase.id}?*`, (route) =>
          caseReadUnavailable
            ? route.fulfill({ status: 503, json: { detail: 'Case read temporarily unavailable' } })
            : route.continue()
        );
        await support.getByRole('button', { name: 'Refresh case', exact: true }).click();
        await expect(support.getByRole('region', { name: 'Support case detail' })).toContainText(
          'Case read temporarily unavailable'
        );
        await expect(
          support.getByRole('button', { name: 'Retry same decision', exact: true })
        ).toBeVisible();
        await support.getByRole('button', { name: 'Retry same decision', exact: true }).click();
        await expect(
          support.getByRole('status').filter({ hasText: 'Decision recorded.' })
        ).toBeVisible();
        caseReadUnavailable = false;
        await support.getByRole('button', { name: 'Refresh case', exact: true }).click();
        await expect(support.getByRole('region', { name: 'Support case detail' })).toContainText(
          'Recorded human decision'
        );
        expect(staffCommands).toHaveLength(2);
        expect(staffCommands[0]).toEqual(staffCommands[1]);
        return (await (await support.request.get(`/api/v1/support/cases/${secondCase.id}`)).json())
          .human_decision;
      });
    await page.bringToFront();
    expect(humanFact.state).toBe('review_window');
    await page.goto(`/orders/${paid.id}#dispute-${secondCase.id}`);
    const humanPanel = page.getByRole('region', { name: 'Human decision and review', exact: true });
    await expect(humanPanel).toContainText('The 48-hour decision review window is open.');
    await expect(returnProgress).toContainText(
      'Wait for the outcome review before arranging a return.'
    );

    await expect(
      page
        .getByRole('region', { name: 'Case resolution', exact: true })
        .getByRole('button', { name: 'Propose case resolution', exact: true })
    ).toHaveCount(0);
    await humanPanel
      .getByLabel('New evidence or context for review', { exact: true })
      .fill('Synthetic new material context for the human to reassess, without any bank details.');
    await humanPanel.getByRole('checkbox', { name: /^I have new evidence or context/ }).check();
    const reviewAttempts: string[] = [];
    let lostReview = false;
    let reviewResponseLost!: () => void;
    const reviewResponseLostPromise = new Promise<void>((resolve) => {
      reviewResponseLost = resolve;
    });
    let supersedingHuman: { id: string; review_until: string } | null = null;
    await page.route(`**/disputes/${secondCase.id}/decision-reviews`, async (route) => {
      reviewAttempts.push(route.request().postData()!);
      if (!lostReview) {
        const response = await route.fetch();
        expect(response.status()).toBe(201);
        expect((await response.json()).state).toBe('review_requested');
        const acceptedWhileUncertain = JSON.parse(
          fixture('human-review', secondCase.id).trim().split('\n').at(-1)!
        );
        expect(acceptedWhileUncertain.state).toBe('under_review');
        supersedingHuman = JSON.parse(
          fixture('human-redecide', secondCase.id).trim().split('\n').at(-1)!
        );
        expect(supersedingHuman!.id).not.toBe(humanFact.id);
        lostReview = true;
        await route.abort('failed');
        reviewResponseLost();
      } else await route.continue();
    });
    const humanBalanceBefore = await (
      await merchant.request.get('/api/v1/commerce/proceeds')
    ).json();
    const changedDecisionPolled = page.waitForResponse(
      async (response) => {
        if (
          response.request().method() !== 'GET' ||
          !response.url().endsWith(`/disputes/${secondCase.id}?messages_page=1`)
        )
          return false;
        return (await response.json()).human_decision?.id !== humanFact.id;
      },
      { timeout: 60000 }
    );
    await humanPanel.getByRole('button', { name: 'Request decision review', exact: true }).click();
    await reviewResponseLostPromise;
    await expect(humanPanel).toContainText('The result is uncertain.');
    await changedDecisionPolled;
    await expect(
      humanPanel.getByRole('button', { name: 'Retry same decision review', exact: true })
    ).toBeEnabled();
    await humanPanel
      .getByRole('button', { name: 'Retry same decision review', exact: true })
      .click();
    await expect(humanPanel).toContainText('Your review request is recorded.');
    expect(reviewAttempts).toHaveLength(2);
    expect(reviewAttempts[0]).toBe(reviewAttempts[1]);
    const reviewed = await (
      await page.request.get(`${orderPath}/disputes/${secondCase.id}`)
    ).json();
    expect(reviewed.human_decision.id).toBe(supersedingHuman!.id);
    expect(reviewed.human_decision.review_until).toBe(supersedingHuman!.review_until);
    expect(reviewed.human_decision.reviews).toHaveLength(0);
    await expect(
      humanPanel.getByLabel('New evidence or context for review', { exact: true })
    ).toHaveValue('');
    await humanPanel
      .getByLabel('New evidence or context for review', { exact: true })
      .fill(
        'Synthetic further evidence for the superseding human decision, scoped only to this review.'
      );
    await humanPanel.getByRole('checkbox', { name: /^I have new evidence or context/ }).check();
    const newDecisionReview = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().endsWith(`/disputes/${secondCase.id}/decision-reviews`)
    );
    await humanPanel.getByRole('button', { name: 'Request decision review', exact: true }).click();
    const submittedNewReview = await (await newDecisionReview).json();
    expect(submittedNewReview.id).toBe(supersedingHuman!.id);
    expect(submittedNewReview.reviews).toHaveLength(1);
    expect(submittedNewReview.review_until).toBe(supersedingHuman!.review_until);
    const staffCsrf = await (await merchant.request.get('/api/v1/auth/csrf')).json();
    expect(
      (
        await merchant.request.post(
          `/api/v1/commerce/support/disputes/${secondCase.id}/decisions`,
          {
            headers: { 'X-CSRF-Token': staffCsrf.csrf_token },
            data: {
              client_id: randomUUID(),
              expected_version: submittedNewReview.version,
              outcomes: { [opened.items[0].item_id]: 'refund_without_return' },
              reason: 'Merchant cannot act as human adjudicator',
            },
          }
        )
      ).status()
    ).toBe(403);
    const reviewedByHuman =
      await test.step('Staff assesses the participant review request', async () => {
        await support.bringToFront();
        await support.reload();
        await support
          .getByRole('button', { name: `Open case ${secondCase.reference}`, exact: true })
          .click();
        const assessmentForm = support.getByRole('form', {
          name: 'Assess buyer review request',
          exact: true,
        });
        await expect(assessmentForm).toBeVisible();
        await expect(assessmentForm.getByLabel('Review assessment', { exact: true })).toBeVisible();
        await assessmentForm
          .getByLabel('Review assessment', { exact: true })
          .selectOption('review_accepted');
        await assessmentForm
          .getByLabel('Assessment rationale', { exact: true })
          .fill('Synthetic human accepted the new evidence for further review');
        await assessmentForm.getByRole('checkbox').check();
        await assessmentForm
          .getByRole('button', { name: 'Record review assessment', exact: true })
          .click();
        await expect(
          support.getByRole('status').filter({ hasText: 'Review assessment recorded.' })
        ).toBeVisible();
        return (await (await support.request.get(`/api/v1/support/cases/${secondCase.id}`)).json())
          .human_decision;
      });
    await page.bringToFront();
    expect(reviewedByHuman.state).toBe('under_review');
    await page.reload();
    await expect(humanPanel).toContainText('New evidence review accepted. Funds remain held');
    await expect(returnProgress).toContainText('Support is reviewing new evidence or context.');
    await expect(returnProgress.getByRole('textbox')).toHaveCount(0);

    await expect(humanPanel).toContainText(
      'Synthetic human accepted the new evidence for further review'
    );
    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      humanBalanceBefore
    );
    const returnedCase = await post(page, `${orderPath}/disputes`, {
      client_id: randomUUID(),
      reason: 'incorrect',
      detail: 'Synthetic incorrect goods require the agreed exact-quantity return.',
      items: [{ item_id: opened.items[0].item_id, quantity: '0.1' }],
    });
    const returnCasePath = `${orderPath}/disputes/${returnedCase.id}`;
    const returnOutcome = await post(merchant, `${returnCasePath}/resolutions`, {
      client_id: randomUUID(),
      outcome: 'return_for_refund',
    });
    await post(page, `${returnCasePath}/resolutions/${returnOutcome.id}/accept`, {
      client_id: randomUUID(),
      acknowledged: true,
    });
    const returnBalances = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    await merchant.goto(`/seller/orders/${paid.id}#dispute-${returnedCase.id}`);
    const sellerReturn = merchant.getByRole('region', { name: 'Return arrangements', exact: true });
    await expect(sellerReturn).toContainText('Return arrangements pending');
    await sellerReturn
      .getByLabel('Return location and instructions', { exact: true })
      .fill(
        'Synthetic private return point: meet our seller-paid courier at the agreed pickup location.'
      );
    await sellerReturn.getByRole('checkbox', { name: /^I will arrange seller-paid/ }).check();
    const proposingReturn = merchant.waitForResponse(
      (r) =>
        r.request().method() === 'POST' && r.url().endsWith(`/disputes/${returnedCase.id}/returns`)
    );
    await sellerReturn
      .getByRole('button', { name: 'Propose return instructions', exact: true })
      .click();
    const proposedReturn = await (await proposingReturn).json();
    expect(proposedReturn.proposal.items[0].quantity).toBe('0.1');
    await page.goto(`/orders/${paid.id}#dispute-${returnedCase.id}`);
    const buyerReturn = page.getByRole('region', { name: 'Return arrangements', exact: true });
    await expect(buyerReturn).toContainText('Synthetic private return point');
    await expect(buyerReturn).toContainText('The buyer does not pay.');
    await expect(
      buyerReturn.getByRole('button', { name: 'Accept return instructions', exact: true })
    ).toBeDisabled();
    const returnAttempts: string[] = [];
    let loseReturn = true;
    await page.route(`**/returns/${proposedReturn.proposal.id}/accept`, async (route) => {
      returnAttempts.push(route.request().postData()!);
      if (loseReturn) {
        const response = await route.fetch();
        expect(response.status()).toBe(201);
        expect((await response.json()).state).toBe('awaiting_return');
        loseReturn = false;
        await route.abort('failed');
      } else await route.continue();
    });
    await buyerReturn
      .getByRole('checkbox', { name: /^I reviewed these return instructions/ })
      .check();
    await buyerReturn
      .getByRole('button', { name: 'Accept return instructions', exact: true })
      .click();
    await expect(buyerReturn).toContainText('The result is uncertain.');
    await buyerReturn
      .getByRole('button', { name: 'Retry same return action', exact: true })
      .click();
    await expect(buyerReturn).toContainText('Return instructions agreed · awaiting returned goods');
    expect(returnAttempts).toHaveLength(2);
    expect(returnAttempts[0]).toBe(returnAttempts[1]);
    expect(
      (await (await page.request.get(returnCasePath)).json()).return_flow.seller_confirmation_due_at
    ).toBeNull();
    const buyerReturnCsrf = await (await page.request.get('/api/v1/auth/csrf')).json();
    expect(
      (
        await page.request.post(`${returnCasePath}/returns/confirm-receipt`, {
          headers: { 'X-CSRF-Token': buyerReturnCsrf.csrf_token },
          data: {
            client_id: randomUUID(),
            expected_version: proposedReturn.version,
            acknowledged: true,
          },
        })
      ).status()
    ).toBe(403);
    expect(
      (
        await merchant.request.post(`${returnCasePath}/returns/confirm-receipt`, {
          data: {
            client_id: randomUUID(),
            expected_version: proposedReturn.version,
            acknowledged: true,
          },
        })
      ).status()
    ).toBe(403);
    const deliveryFact = JSON.parse(
      fixture('return-delivery', returnedCase.id).trim().split('\n').at(-1)!
    );
    expect(deliveryFact.state).toBe('awaiting_seller_confirmation');
    expect(
      new Date(deliveryFact.seller_confirmation_due_at).getTime() -
        new Date(deliveryFact.return_delivery_verified_at).getTime()
    ).toBe(3 * 24 * 60 * 60 * 1000);
    await merchant.reload();
    await expect(sellerReturn).toContainText('Return delivery verified · seller check pending');
    await expect(
      sellerReturn.getByRole('button', { name: 'Record return check', exact: true })
    ).toBeDisabled();
    await sellerReturn.getByRole('checkbox', { name: /^I checked the returned goods/ }).check();
    const checkingReturn = merchant.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/returns/confirm-receipt')
    );
    await sellerReturn.getByRole('button', { name: 'Record return check', exact: true }).click();
    const confirmedReturn = await (await checkingReturn).json();
    expect(confirmedReturn.return_condition_satisfied).toBe(true);
    expect(confirmedReturn.refund_completed).toBe(false);
    await expect(sellerReturn).toContainText(
      'Return condition satisfied · refund processing pending'
    );
    await page.reload();
    await expect(buyerReturn).toContainText(
      'Return condition satisfied · refund processing pending'
    );
    await expect(buyerReturn).toContainText(
      'No bank credit, release of funds or stock restoration is confirmed.'
    );
    const refundProgress = page.getByRole('region', { name: 'Refund progress', exact: true });
    await expect(refundProgress).toContainText('No bank refund has been submitted');
    await expect(refundProgress).not.toContainText('Bank payment confirmed');
    const refundsResponse = await page.request.get(`${orderPath}/refunds`);
    expect(refundsResponse.status()).toBe(200);
    expect((await refundsResponse.json()).operations).toHaveLength(0);
    expect((await foreign.request.get(`${orderPath}/refunds`)).status()).toBe(404);
    expect(
      (
        await page.request.post(`${orderPath}/refunds/process`, {
          data: { client_id: randomUUID() },
        })
      ).status()
    ).toBe(403);
    expect(await (await merchant.request.get('/api/v1/commerce/proceeds')).json()).toEqual(
      returnBalances
    );
    const bankPanel = refundProgress.getByRole('region', {
      name: 'Refund bank account',
      exact: true,
    });
    await bankPanel
      .getByRole('combobox', { name: 'Bank', exact: true })
      .selectOption({ label: 'Synthetic Bank' });
    await bankPanel.getByLabel('Account number', { exact: true }).fill('0123456789');
    const resolutionBodies: string[] = [];
    await page.route('**/refund-bank/resolve', async (route) => {
      resolutionBodies.push(route.request().postData() || '');
      if (resolutionBodies.length === 1) {
        await route.fetch();
        await route.abort('failed');
      } else await route.continue();
    });
    await bankPanel.getByRole('button', { name: 'Check account name', exact: true }).click();
    await bankPanel
      .getByRole('button', { name: 'Retry the same bank request', exact: true })
      .click();
    await expect(bankPanel).toContainText('Synthetic Buyer');
    await expect(bankPanel).toContainText('account ending 6789');
    expect(resolutionBodies).toHaveLength(2);
    expect(resolutionBodies[0]).toBe(resolutionBodies[1]);
    await expect(bankPanel.getByLabel('Account number', { exact: true })).toHaveValue('');
    const confirmBank = bankPanel.getByRole('button', {
      name: 'Confirm refund account',
      exact: true,
    });
    await expect(confirmBank).toBeDisabled();
    await bankPanel.getByRole('checkbox', { name: /I recognise this account name/ }).check();
    await confirmBank.click();
    await expect(bankPanel).toContainText('· confirmed');
    const merchantRefunds = await (await merchant.request.get(`${orderPath}/refunds`)).json();
    expect(merchantRefunds.bank).toBeNull();
    expect(JSON.stringify(merchantRefunds)).not.toContain('0123456789');
    expect(JSON.stringify(merchantRefunds)).not.toContain('Synthetic Buyer');
    const account = (await (await page.request.get(`${orderPath}/refunds`)).json()).bank;
    expect(
      (
        await page.request.post(`${orderPath}/refund-bank/confirm`, {
          data: { resolution_id: account.id, acknowledged: true },
        })
      ).status()
    ).toBe(403);
    expect((await foreign.request.get(`${orderPath}/refund-bank/banks`)).status()).toBe(404);
    const refundResult = JSON.parse(fixture('refund-process', paid.id).trim().split('\n').at(-1)!);
    expect(refundResult.live_provider_calls).toBe(0);
    expect(refundResult.confirmed).toBeGreaterThan(0);
    await page.reload();
    await expect(refundProgress).toContainText('Bank payment confirmed');
    await expect(buyerReturn).toContainText('Refund completed');
    await expect(buyerReturn).not.toContainText(
      'No bank credit, release of funds or stock restoration is confirmed.'
    );
    await expect(page.getByRole('region', { name: 'Case resolution', exact: true })).toContainText(
      'Resolution completed'
    );
    await expect(
      page.getByRole('region', { name: 'Case resolution', exact: true })
    ).not.toContainText('processing pending');
    await merchant.reload();
    const stockOverview = await (await merchant.request.get(`${orderPath}/refunds`)).json();
    const stockItem = stockOverview.stock_outcomes.find(
      (s: { can_assess: boolean }) => s.can_assess
    );
    expect(stockItem).toBeTruthy();
    const stockPanel = merchant.getByRole('region', { name: 'Refund progress', exact: true });
    const assessment = stockPanel
      .getByText(
        `${stockItem.product_name} · ${stockItem.variant_name} · ${stockItem.quantity} ${stockItem.unit_name}`,
        { exact: true }
      )
      .last()
      .locator('..');
    await expect(
      assessment.getByRole('checkbox', {
        name: 'Restore this returned quantity to stock',
        exact: true,
      })
    ).not.toBeChecked();
    await assessment
      .getByRole('checkbox', { name: 'Restore this returned quantity to stock', exact: true })
      .check();
    await expect(
      assessment.getByRole('button', { name: 'Save stock assessment', exact: true })
    ).toBeDisabled();
    await assessment
      .getByRole('checkbox', { name: /I checked the original product and variant/ })
      .check();
    const stocking = merchant.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().includes('/refund-stock/')
    );
    await assessment.getByRole('button', { name: 'Save stock assessment', exact: true }).click();
    expect((await stocking).status()).toBe(200);
    await expect(assessment).toContainText('Returned to available stock');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 390, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await expect(page.locator('main')).not.toContainText(opened.id);
    await page.screenshot({ path: '/tmp/martsplaza-t04-retention-dispute.png', fullPage: true });
    await page.goto(`/orders/${paid.id}/review`);
    await expect(
      page.getByRole('heading', { name: 'Review your purchase', exact: true })
    ).toBeVisible();
    const feedback = page
      .locator('form')
      .filter({ has: page.getByRole('heading', { name: product.name, exact: true }) });
    await feedback.getByRole('radio', { name: '1 ★', exact: true }).check();
    await feedback
      .getByLabel('Your feedback', { exact: true })
      .fill('The wrong item arrived. The merchant arranged a refund.');
    await expect(feedback).toContainText('You can still publish honest feedback now.');
    await feedback.getByRole('checkbox').check();
    const publishingReview = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().includes('/api/v1/reviews/purchases/')
    );
    await feedback.getByRole('button', { name: 'Publish review', exact: true }).click();
    expect((await publishingReview).status()).toBe(200);
    await expect(
      page
        .locator('article')
        .getByText('The wrong item arrived. The merchant arranged a refund.', { exact: true })
    ).toBeVisible();
    await page.reload();
    await expect(
      page
        .locator('article')
        .getByText('The wrong item arrived. The merchant arranged a refund.', { exact: true })
    ).toBeVisible();
    await page.goto(`/product/${product.id}`);
    const publicFeedback = page.getByRole('region', { name: 'Product reviews', exact: true });
    await expect(publicFeedback).toContainText('1 verified review');
    await expect(publicFeedback).toContainText(
      'The wrong item arrived. The merchant arranged a refund.'
    );
    const photoFollowup = publicFeedback
      .locator('details')
      .filter({ hasText: 'Add a photo follow-up' });
    await photoFollowup.locator('summary').click();
    await photoFollowup
      .getByLabel('Photo', { exact: true })
      .setInputFiles(resolve(process.cwd(), 'e2e/fixtures/product.png'));
    await photoFollowup
      .getByLabel('Photo caption', { exact: true })
      .fill('Photo of the received item.');
    await photoFollowup.getByRole('checkbox').check();
    // Interrupt the actual upload response. Re-sending an intercepted multipart
    // request through route.fetch can omit file bytes from Chromium's request data.
    const uploadTransport = await page.context().newCDPSession(page);
    let photoResponseLost = false;
    let photoTransportStatus: number | undefined;
    await uploadTransport.send('Fetch.enable', {
      patterns: [{ urlPattern: '*/api/v1/reviews/threads/*/photos', requestStage: 'Response' }],
    });
    uploadTransport.on('Fetch.requestPaused', async (event) => {
      if (event.request.method === 'POST' && !photoResponseLost) {
        photoTransportStatus = event.responseStatusCode;
        photoResponseLost = true;
        await uploadTransport.send('Fetch.failRequest', {
          requestId: event.requestId,
          errorReason: 'Failed',
        });
      } else await uploadTransport.send('Fetch.continueRequest', { requestId: event.requestId });
    });
    await photoFollowup
      .getByRole('button', { name: 'Publish photo follow-up', exact: true })
      .click();
    await expect(photoFollowup.getByRole('alert')).toBeVisible();
    expect(photoTransportStatus).toBe(200);
    expect(photoResponseLost).toBe(true);
    await uploadTransport.send('Fetch.disable');
    await uploadTransport.detach();
    await photoFollowup
      .getByRole('button', { name: 'Publish photo follow-up', exact: true })
      .click();
    await expect(photoFollowup.getByRole('status')).toHaveText('Photo follow-up published.');
    const receivedPhoto = publicFeedback.getByRole('img', {
      name: 'Photo of the received item.',
      exact: true,
    });
    await expect(receivedPhoto).toHaveCount(1);
    await expect(receivedPhoto).toBeVisible();
    await expect
      .poll(async () =>
        receivedPhoto.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)
      )
      .toBe(true);
    await merchant.goto(`/product/${product.id}`);
    const merchantThread = merchant.getByRole('region', { name: 'Product reviews', exact: true });
    await merchantThread
      .getByLabel('Add a follow-up', { exact: true })
      .fill('Thank you for reporting this. We have resolved the refund.');
    await merchantThread.getByRole('button', { name: 'Publish comment', exact: true }).click();
    await expect(
      merchantThread.getByText('Thank you for reporting this. We have resolved the refund.', {
        exact: true,
      })
    ).toBeVisible();
    await page.reload();
    await expect(publicFeedback).toContainText('Merchant');
    await expect(publicFeedback).toContainText(
      'Thank you for reporting this. We have resolved the refund.'
    );
    const accountSave = page.getByRole('button', {
      name: /^(Save for later|Saved to your account|Saved on this device)/,
    });
    await expect(accountSave).toBeEnabled();
    await accountSave.click();
    await expect(accountSave).toContainText('Saved to your account');
    await page.reload();
    await expect(accountSave).toContainText('Saved to your account');
    await page.goto('/saved');
    await expect(page.getByRole('heading', { name: product.name, exact: true })).toBeVisible();
    const foreignState = await foreign.request.get(`/api/v1/engagement/products/${product.id}/me`);
    expect((await foreignState.json()).saved).toBe(false);
    await page.goto(`/store/${product.store.id}`);
    await page.bringToFront();
    const like = page.getByRole('button', { name: `Like ${product.name}`, exact: true });
    // Feed engagement is loaded when its card approaches the viewport.
    await like.scrollIntoViewIfNeeded();
    await expect(like).toBeEnabled();
    const beforeLikes = (
      await (await page.request.get(`/api/v1/engagement/products/${product.id}/likes`)).json()
    ).like_count;
    await like.click();
    await expect(like).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await like.scrollIntoViewIfNeeded();
    await expect(like).toHaveAttribute('aria-pressed', 'true');
    expect(
      (await (await foreign.request.get(`/api/v1/engagement/products/${product.id}/likes`)).json())
        .like_count
    ).toBe(beforeLikes + 1);
    const reviewRows = (
      await (await page.request.get(`/api/v1/reviews/product/${product.id}`)).json()
    ).items;
    const moderationWork = JSON.parse(
      fixture('support-moderation', reviewRows[0].id).trim().split('\n').at(-1)!
    );
    await support.bringToFront();
    await support.goto('/support');
    await support
      .getByRole('button', { name: `Open review ${moderationWork.reference}`, exact: true })
      .click();
    const moderationForm = support.getByRole('form', {
      name: 'Moderate reported review',
      exact: true,
    });
    const photoEvidence = support
      .getByRole('link', { name: /Download comment .* photo 1/ })
      .first();
    await expect(photoEvidence).toBeVisible();
    const photoEvidenceUrl = (await photoEvidence.getAttribute('href'))!;
    const evidenceResponse = await support.request.get(photoEvidenceUrl);
    expect(evidenceResponse.status()).toBe(200);
    expect(evidenceResponse.headers()['content-type']).toContain('image/webp');
    expect(evidenceResponse.headers()['cache-control']).toContain('no-store');
    expect((await page.request.get(photoEvidenceUrl)).status()).toBe(403);
    await moderationForm.getByLabel('Review action', { exact: true }).selectOption('no_action');
    await moderationForm
      .getByLabel('Moderation ground', { exact: true })
      .selectOption('no_violation');
    await moderationForm.getByRole('checkbox').check();
    await moderationForm.getByRole('button', { name: 'Record review action', exact: true }).click();
    await expect(
      support.getByRole('region', { name: 'Assigned moderation and financial reviews' })
    ).toContainText('Review action recorded.');
    await page.bringToFront();
    await page.goto(`/product/${product.id}`);
    await expect(publicFeedback).toContainText(
      'The wrong item arrived. The merchant arranged a refund.'
    );
    await expect(publicFeedback).toContainText(
      'Synthetic spam promotion: repeated unwanted advertising.'
    );
    await support.bringToFront();
    await moderationForm.getByLabel('Review action', { exact: true }).selectOption('hide');
    await moderationForm
      .getByLabel('Content to review', { exact: true })
      .selectOption(moderationWork.comment_id);
    await moderationForm.getByLabel('Moderation ground', { exact: true }).selectOption('spam');
    await moderationForm.getByRole('checkbox').check();
    const hidden = support.waitForResponse(
      (r) => r.url().includes('/moderation') && r.request().method() === 'POST'
    );
    await moderationForm.getByRole('button', { name: 'Record review action', exact: true }).click();
    expect((await hidden).status()).toBe(200);
    await page.bringToFront();
    await page.reload();
    await expect(publicFeedback).not.toContainText(
      'Synthetic spam promotion: repeated unwanted advertising.'
    );
    await expect(publicFeedback).toContainText(
      'The wrong item arrived. The merchant arranged a refund.'
    );
    await support.bringToFront();
    await support.getByRole('button', { name: 'Refresh assigned review', exact: true }).click();
    await moderationForm.getByLabel('Review action', { exact: true }).selectOption('restore');
    await moderationForm.getByLabel('Moderation ground', { exact: true }).selectOption('spam');
    await moderationForm.getByRole('checkbox').check();
    const restored = support.waitForResponse(
      (r) => r.url().includes('/moderation') && r.request().method() === 'POST'
    );
    await moderationForm.getByRole('button', { name: 'Record review action', exact: true }).click();
    expect((await restored).status()).toBe(200);
    await page.bringToFront();
    await page.reload();
    await expect(publicFeedback).toContainText(
      'Synthetic spam promotion: repeated unwanted advertising.'
    );
    const moneyBeforeReview = await (
      await merchant.request.get('/api/v1/commerce/proceeds')
    ).json();
    await support.bringToFront();
    await support
      .getByRole('button', { name: `Open review ${moderationWork.finance_reference}`, exact: true })
      .click();
    const financeForm = support.getByRole('form', {
      name: 'Review financial reconciliation',
      exact: true,
    });
    await financeForm.getByLabel('Review action', { exact: true }).selectOption('keep_held');
    await financeForm.getByRole('checkbox').check();
    const reviewedFinance = support.waitForResponse(
      (r) => r.url().endsWith('/reconciliation') && r.request().method() === 'POST'
    );
    await financeForm.getByRole('button', { name: 'Record review action', exact: true }).click();
    const reviewFinanceResponse = await reviewedFinance;
    expect(reviewFinanceResponse.status()).toBe(200);
    expect((await reviewFinanceResponse.json()).money_moved).toBe(false);
    const moneyAfterReview = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    for (const amount of ['held_minor', 'available_minor', 'processing_minor', 'disputed_minor'])
      expect(moneyAfterReview[amount]).toBe(moneyBeforeReview[amount]);
    await merchant.goto('/seller');
    const workspaceReport = await (
      await merchant.request.get('/api/v1/merchant/workspace/operations')
    ).json();
    expect(workspaceReport.order_count).toBeGreaterThan(0);
    const proceedsReport = await (await merchant.request.get('/api/v1/commerce/proceeds')).json();
    const ngn = (value: string) => {
      const minor = BigInt(value);
      return `₦${(minor / BigInt(100)).toLocaleString('en-NG')}.${(minor % BigInt(100)).toString().padStart(2, '0')}`;
    };
    await expect(
      merchant.getByRole('img', {
        name: `Paid merchandise chart for ${workspaceReport.order_count} orders totaling ${ngn(workspaceReport.total_minor)}`,
      })
    ).toBeVisible();
    const availableCard = merchant.getByRole('link').filter({ hasText: 'Available proceeds' });
    await expect(availableCard).toContainText(ngn(proceedsReport.available_minor));
    await expect(merchant.getByRole('region', { name: 'Marts activity' })).toBeVisible();
    await expect(merchant.getByRole('region', { name: 'Fulfilment deadlines' })).toBeVisible();
  } finally {
    await Promise.allSettled([
      merchantContext.close(),
      foreignContext.close(),
      supportContext.close(),
    ]);
  }
});

test('invited support uses session MFA and revocation', async ({ page, browser }) => {
  const account = accounts.discovery;
  async function login(target: Page) {
    await target.goto('/login');
    await target.getByLabel('Email address', { exact: true }).fill(account.email);
    await target.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await target.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(target).not.toHaveURL(/\/login$/);
    await target.goto('/support');
  }
  await login(page);
  await expect(
    page.getByRole('heading', { name: 'Support access unavailable', exact: true })
  ).toBeVisible();
  fixture('support-invite');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Set up your authenticator', exact: true })
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  );
  const enrollment = page.waitForResponse(
    (response) =>
      response.url().endsWith('/support/mfa/enroll') && response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Begin authenticator setup', exact: true }).click();
  const response = await enrollment;
  expect(response.status()).toBe(200);
  const { secret } = await response.json();
  expect(response.headers()['cache-control']).toContain('no-store');
  // Independent authenticator calculation using Node's HMAC implementation.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...(secret as string)]
    .map((char) => alphabet.indexOf(char).toString(2).padStart(5, '0'))
    .join('');
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', bytes).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  const otp = ((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
  await page.getByLabel('Authenticator code', { exact: true }).fill(otp);
  await page.getByRole('button', { name: 'Verify support access', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Assigned support cases' })).toContainText(
    'No cases are assigned to you.'
  );
  expect(await page.content()).not.toContain(secret);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Assigned support cases' })).toBeVisible();
  const otherContext = await browser.newContext();
  try {
    const other = await otherContext.newPage();
    await login(other);
    await expect(
      other.getByRole('heading', { name: 'Verify your support session', exact: true })
    ).toBeVisible();
    await expect(other.getByRole('region', { name: 'Assigned support cases' })).toHaveCount(0);
  } finally {
    await otherContext.close();
  }
  fixture('support-revoke');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Support access unavailable', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Assigned support cases' })).toHaveCount(0);
});
