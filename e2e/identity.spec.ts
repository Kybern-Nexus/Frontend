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
let accounts: Record<
  'buyer' | 'merchant' | 'returning' | 'onboarding',
  { id: string; email: string }
>;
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

test('merchant catalog shares exact bulk stock, protects floors and retries once', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(accounts.merchant.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
  const created = await page.request.post('/api/v1/store/create', {
    headers: { Origin: 'http://127.0.0.1:3011', 'X-CSRF-Token': csrf },
    data: { store_name: `Synthetic ${run}`, location: 'Synthetic Lagos' },
  });
  expect(created.status()).toBe(201);
  await page.goto('/inventory');
  await page.getByLabel('Product name', { exact: true }).fill('Synthetic rice');
  await page.getByLabel('Category', { exact: true }).fill('Raw food');
  await page.getByLabel('Stock type', { exact: true }).selectOption('measure');
  await page.getByLabel('Base stock unit', { exact: true }).fill('kg');
  await page.getByLabel('Asking price (₦)', { exact: true }).fill('1000');
  await page.getByLabel('Private minimum price (₦)', { exact: true }).fill('800');
  await page.getByLabel('Allow customers to negotiate').check();
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Synthetic rice', exact: true })).toBeVisible();
  await page.getByLabel('SKU / variant name', { exact: true }).fill('Premium white');
  await page.getByLabel('Minimum quantity (kg)', { exact: true }).fill('0.5');
  await page.getByLabel('Allowed increment (kg)', { exact: true }).fill('0.5');
  await page.getByRole('button', { name: 'Add variant', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Premium white', exact: true })).toBeVisible();
  await page.getByLabel('Quantity', { exact: true }).fill('10');
  await page.getByLabel('Reason / reference', { exact: true }).fill('Opening stock');
  await page.getByRole('button', { name: 'Record change', exact: true }).click();
  await expect(page.locator('strong').filter({ hasText: '10 kg' })).toBeVisible();
  await page.getByRole('button', { name: 'Publish product', exact: true }).click();
  await expect(page.getByText('published', { exact: true })).toBeVisible();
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
    .getByLabel('Product photo', { exact: false })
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
  fixture('project');
  await page.goto('/explore');
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill('Synthetic rice');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Synthetic rice', exact: true })).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Find a store by name' })
    .fill('No matching synthetic store');
  await expect(page.getByRole('status').filter({ hasText: 'No matching stores.' })).toBeVisible();
});

test('store conversation survives separate negotiations and seller confirmation stays scoped', async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  const sellerContext = await browser.newContext();
  await sellerContext.route('**/*', (route) =>
    new URL(route.request().url()).origin === 'http://127.0.0.1:3011'
      ? route.continue()
      : route.abort('blockedbyclient')
  );
  const seller = await sellerContext.newPage();
  try {
    await seller.goto('/login');
    await seller.getByPlaceholder('Email address').fill(accounts.merchant.email);
    await seller.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
    await seller.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(seller).toHaveURL('http://127.0.0.1:3011/seller');
    const ownProducts = (
      await (await seller.request.get('/api/v1/catalog/merchant/products')).json()
    ).items;
    const ownProduct = ownProducts.find((item: { name: string }) => item.name === 'Synthetic rice');
    expect(ownProduct).toBeTruthy();
    await page.goto('/login');
    await page.getByPlaceholder('Email address').fill(accounts.returning.email);
    await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL('http://127.0.0.1:3011/');
    const product = await (
      await page.request.get('/api/v1/catalog/products/' + ownProduct.id)
    ).json();
    expect(product).toBeTruthy();
    await page.goto('/messages');
    await page.getByRole('textbox', { name: 'Find a store by name' }).fill(product.store.name);
    await page.getByRole('combobox', { name: 'Store', exact: true }).selectOption(product.store.id);
    await page.getByRole('button', { name: 'Open conversation', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: product.store.name, exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Start negotiation', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Negotiation control', exact: true })
    ).toBeVisible();
    await page.getByLabel('Message', { exact: true }).fill('Can I buy this size again next time?');
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(
      page.getByText('Can I buy this size again next time?', { exact: true })
    ).toBeVisible();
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
    await seller.goto('/conversations');
    await seller
      .getByRole('combobox', { name: 'Conversation', exact: true })
      .selectOption(thread.id);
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
    await expect(seller.getByText(/Responding: Seller/)).toBeVisible();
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
    await page.getByRole('button', { name: 'Start negotiation', exact: true }).click();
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
    await seller.getByRole('checkbox', { name: 'Reward loyalty', exact: true }).check();
    await seller.getByRole('button', { name: 'Save preferences', exact: true }).click();
    await expect(seller.getByRole('status')).toContainText('Preferences saved.');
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
  await page.getByPlaceholder('First name').fill('Synthetic');
  await page.getByPlaceholder('Last name').fill('Registration');
  await page.getByPlaceholder('Email address').fill(email);
  await page.locator('#password').fill(password);
  await page.getByPlaceholder('Confirm Password').fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email$/);
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(email);
  await page.getByPlaceholder('Enter your Password').fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email$/);
  await expect(page.getByLabel('Email address', { exact: true })).toHaveValue(email);
  await page.getByRole('button', { name: 'Resend verification email', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'fresh verification link' })
  ).toBeVisible();
  const verification = JSON.parse(fixture('mail').trim().split('\n').at(-1)!);
  expect(verification.purpose).toBe('verify');
  await page.goto('/verify-successful?token=' + encodeURIComponent(verification.token));
  await expect(page).toHaveURL(/\/login$/);
  async function signIn(secret: string) {
    await page.getByPlaceholder('Email address').fill(email);
    await page.getByPlaceholder('Enter your Password').fill(secret);
    const result = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api/v1/auth/login') &&
        r.request().method() === 'POST' &&
        r.status() !== 403
    );
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    expect((await result).status()).toBe(200);
    await expect
      .poll(async () => (await page.request.get('/api/v1/auth/session')).status())
      .toBe(200);
  }
  await signIn(password);
  await page.goto('/forgot-password');
  await page.getByPlaceholder('Email address').fill(email);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page).toHaveURL(/\/check-email$/);
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  const reset = JSON.parse(fixture('mail').trim().split('\n').at(-1)!);
  expect(reset.purpose).toBe('reset');
  await page.goto('/reset-password?token=' + encodeURIComponent(reset.token));
  await page.locator('#hashed-password').fill(replacement);
  await page.getByPlaceholder('Confirm Password').fill(replacement);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(replacement);
});

test('an invalid verification link never displays verification success', async ({ page }) => {
  await page.goto('/verify-successful?token=invalid-synthetic-token');
  await expect(
    page.getByRole('heading', { name: 'Verification link could not be confirmed' })
  ).toBeVisible();
  await expect(page.getByText('Email verified successfully', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Request a new verification link' })).toBeVisible();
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
  await page.getByPlaceholder('Email address').fill(accounts.onboarding.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/seller$/);
  await page.goto('/create-store');
  await page.getByPlaceholder('Enter your online store name').fill(`Onboarding ${run}`);
  await page
    .getByPlaceholder('Give a brief description of your store')
    .fill('Synthetic owner-managed store');
  await page.getByPlaceholder('Enter your address').fill('A'.repeat(251));
  await page.getByLabel('State', { exact: true }).fill('Kano');
  await page.getByLabel('LGA', { exact: true }).fill('Old LGA');
  await page.getByLabel('State', { exact: true }).fill('Lagos');
  await expect(page.getByLabel('LGA', { exact: true })).toHaveValue('');
  await page.getByLabel('LGA', { exact: true }).fill('Ikeja');
  await page.getByPlaceholder('Enter your city/town').fill('Lagos');
  await page.getByRole('button', { name: 'Save & continue', exact: true }).click();
  await expect(page).toHaveURL(/\/store-logo$/);
  await page.getByRole('button', { name: 'Save & continue', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('250 characters');
  expect((await page.request.get('/api/v1/store/store')).status()).toBe(404);
  await page.goBack();
  await expect(page).toHaveURL(/\/create-store$/);
  await page.getByPlaceholder('Enter your address').fill('12 Synthetic Road');
  await page.getByRole('button', { name: 'Save & continue', exact: true }).click();
  await page.getByLabel('Store logo', { exact: true }).setInputFiles('e2e/fixtures/product.png');
  await page.getByRole('button', { name: 'Save & continue', exact: true }).click();
  await expect(page).toHaveURL(/\/store$/);
  const store = (await (await page.request.get('/api/v1/store/store')).json()).data;
  expect(store.store_name).toBe(`Onboarding ${run}`);
  expect(store.location).toBe('12 Synthetic Road, Ikeja, Lagos, Lagos');
  expect(store.logo_url).toContain('/api/v1/media/public/');
  const logo = new URL(store.logo_url, 'http://127.0.0.1:3011');
  const image = await page.request.get(logo.pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/webp');
  expect(await (await page.request.get('/api/config')).json()).not.toHaveProperty('placesApiKey');
  await page.getByRole('link', { name: 'Manage my inventory' }).click();
  await expect(page).toHaveURL(/\/inventory$/);
});

test('merchant configures and clears a product quantity threshold by name', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(accounts.merchant.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/seller');
  await page.goto('/inventory');
  await page.getByRole('link', { name: 'Product selling preferences', exact: true }).click();
  await expect(
    page.getByText('Product preferences: Synthetic rice', { exact: true })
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
  await page.getByPlaceholder('Email address').fill(accounts.returning.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const threads = (await (await page.request.get('/api/v1/conversations')).json()).items;
  expect(threads.length).toBeGreaterThan(0);
  await page.goto('/messages');
  await page
    .getByRole('combobox', { name: 'Conversation', exact: true })
    .selectOption(threads[0].id);
  await page.getByRole('button', { name: 'Start negotiation', exact: true }).click();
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
  await page.getByPlaceholder('Email address').fill(accounts.returning.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const thread = (await (await page.request.get('/api/v1/conversations')).json()).items[0];
  await page.goto('/messages');
  await page.getByRole('combobox', { name: 'Conversation', exact: true }).selectOption(thread.id);
  await page.getByRole('button', { name: 'Start negotiation', exact: true }).click();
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
    await seller.getByPlaceholder('Email address').fill(accounts.merchant.email);
    await seller.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
    await seller.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(seller).toHaveURL('http://127.0.0.1:3011/seller');
    await seller.goto('/conversations');
    await seller
      .getByRole('combobox', { name: 'Conversation', exact: true })
      .selectOption(thread.id);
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

test('PricePal replies have clear attribution, clarify okay and require explicit deal acceptance', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email address').fill(accounts.returning.email);
  await page.getByPlaceholder('Enter your Password').fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  const threads = (await (await page.request.get('/api/v1/conversations')).json()).items;
  await page.goto('/messages');
  await page
    .getByRole('combobox', { name: 'Conversation', exact: true })
    .selectOption(threads[0].id);
  await page.getByRole('button', { name: 'Start negotiation', exact: true }).click();
  const offers = page.getByRole('region', { name: 'Offers and deal summaries' });
  await expect(offers).toBeVisible();
  const messages = page.locator('[aria-label="Conversation messages"]');
  async function say(text: string) {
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
  await expect(messages.getByText('PricePal · store assistant', { exact: true })).toHaveCount(1);
  await expect(messages).toContainText('Stock is not held by this conversation.');
  await say('Okay');
  await expect(messages).toContainText('Would you like to take the current offer?');
  await expect(
    messages.getByRole('button', { name: 'Review deal summary', exact: true })
  ).toHaveCount(0);
  await say("I'll take the deal");
  await messages.getByRole('button', { name: 'Review deal summary', exact: true }).click();
  const summary = offers.getByRole('form', { name: 'Deal summary' });
  await expect(summary).toBeVisible();
  await expect(
    summary.getByRole('checkbox', { name: 'I accept the product', exact: false })
  ).not.toBeChecked();
  const selectionId = await page
    .getByRole('combobox', { name: 'Negotiation session', exact: true })
    .inputValue();
  const state = await (
    await page.request.get(`/api/v1/conversations/negotiations/${selectionId}/offers`)
  ).json();
  expect(state.agreement).toBeNull();
  await expect(messages).not.toContainText(selectionId);
  await summary.getByRole('button', { name: 'Cancel summary', exact: true }).click();
  await say('simulate unavailable');
  await expect(messages).toContainText('I couldn’t work through that message right now.');
});
