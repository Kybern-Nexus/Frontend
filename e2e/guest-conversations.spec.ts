import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { resolve } from 'node:path';
const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
const guests = new Set<string>();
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
      ...(mode === 'cleanup' ? { input: JSON.stringify([...guests]) } : {}),
    }
  );
}
let accounts: Record<string, { id: string; email: string }>;
let store: { store_id: string; product_id: string; store_name: string };
test.beforeAll(() => {
  accounts = JSON.parse(fixture('seed').trim().split('\n').at(-1)!);
  store = JSON.parse(fixture('web').trim().split('\n').at(-1)!);
});
test.afterAll(() => {
  fixture('cleanup');
});
test.afterEach(async ({ context }) => {
  for (const c of await context.cookies())
    if (c.name === 'anonymous_session')
      guests.add(createHash('sha256').update(c.value).digest('hex'));
});

test('guest bargains from a product and carries the same private history and offer into an existing account', async ({
  page,
  context,
  browser,
}) => {
  test.setTimeout(120000);
  await page.goto('/product/' + store.product_id);
  const added = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
  );
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  expect((await added).status()).toBe(200);
  const cartGuest = (await context.cookies()).find((c) => c.name === 'anonymous_session')!;
  await page.getByRole('button', { name: 'Talk price with Marts', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Make an Offer', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Make an Offer', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Talk price with Marts', exact: true }).click();
  await page.getByPlaceholder('e.g 10,000', { exact: true }).fill('9000');
  await page.getByPlaceholder('Add a note to the seller').fill('Guest journey note');
  await page.getByRole('button', { name: 'Submit Offer', exact: true }).click();
  await expect(page).toHaveURL(/\/messages\?conversation_id=/);
  await expect(page.getByText('You’re chatting as a guest.', { exact: false })).toBeVisible();
  const cookie = (await context.cookies()).find((c) => c.name === 'anonymous_session')!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.value === cartGuest.value).toBe(true);
  guests.add(createHash('sha256').update(cookie.value).digest('hex'));
  const before = await page.request.get('/api/v1/conversations');
  expect(before.status()).toBe(200);
  const original = (await before.json()).items[0].id;
  await expect(page.getByText(/Guest journey note/).first()).toBeVisible();
  await page.getByRole('button', { name: '🤝 View Deal & Offers', exact: true }).click();
  await page.getByRole('button', { name: 'Request price offer', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'Sign in to review this deal', exact: true })
  ).toBeVisible();
  await page.getByRole('link', { name: 'Sign in to review this deal', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(accounts.buyer.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/messages(?:\?|$)/);
  await expect(page.getByLabel('Message', { exact: true })).toBeEnabled();
  await expect(page.getByText(/Guest journey note/).first()).toBeVisible();
  await expect(page.getByText('You’re chatting as a guest.', { exact: false })).toHaveCount(0);
  const listed = (await (await page.request.get('/api/v1/conversations')).json()).items;
  expect(listed.filter((r: { store_id: string }) => r.store_id === store.store_id)).toHaveLength(1);
  const cart = await (await page.request.get('/api/v1/commerce/cart')).json();
  expect(
    cart.stores
      .flatMap((s: { items: { product_id: string }[] }) => s.items)
      .some((i: { product_id: string }) => i.product_id === store.product_id)
  ).toBe(true);
  await page.getByRole('button', { name: '🤝 View Deal & Offers', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Review deal summary', exact: true })
  ).toBeVisible();
  const other = await browser.newContext();
  await other.addCookies([cookie]);
  const stolen = await other.request.get('http://127.0.0.1:3011/api/v1/conversations/' + original);
  expect(stolen.status()).toBe(409);
  expect(await stolen.text()).not.toContain('Guest journey note');
  await other.close();
});

test('guest conversation remains available after fresh registration, email verification and buyer role selection', async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  await page.goto('/messages?store_id=' + store.store_id);
  await expect(page.getByLabel('Message', { exact: true })).toBeEnabled();
  await page.getByLabel('Message', { exact: true }).fill('Guest before registration');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByText('Guest before registration', { exact: true })).toBeVisible();
  for (const c of await context.cookies())
    if (c.name === 'anonymous_session')
      guests.add(createHash('sha256').update(c.value).digest('hex'));
  await page.getByRole('link', { name: 'create an account', exact: true }).click();
  const email = `browser-registration-${run}@example.com`;
  const password = 'FreshGuestBrowserPassword!123';
  await page.getByLabel('First name', { exact: true }).fill('Synthetic');
  await page.getByLabel('Last name', { exact: true }).fill('Guest');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.locator('#password').fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.locator('input[name=consent]').check();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  const verification = JSON.parse(fixture('mail').trim().split('\n').at(-1)!);
  expect(verification.purpose).toBe('verify');
  await page.goto('/verify-successful?token=' + encodeURIComponent(verification.token));
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/\/user-type/);
  await page.getByRole('radio', { name: /buy/i }).check();
  await page.getByRole('button', { name: 'Save role & continue', exact: false }).click();
  await expect(page).toHaveURL(/\/messages(?:\?|$)/);
  await expect(page.getByText('Guest before registration', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Message', { exact: true })).toBeEnabled();
});

test('away merchant and closed physical hours keep authorized Marts sales separate from online pause', async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  const merchant = await browser.newContext();
  const origin = 'http://127.0.0.1:3011';
  try {
    const csrf = (await (await merchant.request.get(origin + '/api/v1/auth/csrf')).json())
      .csrf_token;
    expect(
      (
        await merchant.request.post(origin + '/api/v1/auth/login', {
          headers: { Origin: origin, 'X-CSRF-Token': csrf },
          data: { email: accounts.merchant.email, password: 'SyntheticBrowserPassword!123' },
        })
      ).status()
    ).toBe(200);
    const token = (await (await merchant.request.get(origin + '/api/v1/auth/csrf')).json())
      .csrf_token;
    const headers = { Origin: origin, 'X-CSRF-Token': token };
    expect(
      (
        await merchant.request.patch(origin + '/api/v1/store/update/' + store.store_id, {
          headers,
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
    await page.goto('/store/' + store.store_id);
    const availability = page.getByRole('group', { name: 'Store availability', exact: true });
    await expect(availability).toContainText('Merchant away');
    await expect(availability).toContainText('Physical store closed now');
    await expect(availability).toContainText('Accepting online orders');
    if (process.env.MARTSPLAZA_BROWSER_EVIDENCE_DIR)
      await page.screenshot({
        path: resolve(process.env.MARTSPLAZA_BROWSER_EVIDENCE_DIR, 'r01-store-availability.png'),
      });
    await page.getByRole('button', { name: 'About & Hours', exact: true }).click();
    await expect(page.getByText('mon: Closed', { exact: true })).toBeVisible();
    await expect(
      page.getByText(/Merchant presence, online orders and physical opening hours are separate/)
    ).toBeVisible();
    await page.goto('/product/' + store.product_id);
    await page.getByRole('button', { name: 'Talk price with Marts', exact: true }).click();
    await page.getByPlaceholder('e.g 10,000', { exact: true }).fill('9000');
    await page.getByRole('button', { name: 'Submit Offer', exact: true }).click();
    await expect(page).toHaveURL(/\/messages\?conversation_id=/);
    await page.getByRole('button', { name: '🤝 View Deal & Offers', exact: true }).click();
    await page.getByRole('button', { name: 'Request price offer', exact: true }).click();
    await expect(
      page.getByRole('link', { name: 'Sign in to review this deal', exact: true })
    ).toBeVisible();
    const policy = await (
      await merchant.request.get(origin + '/api/v1/conversations/policies')
    ).json();
    expect(
      (
        await merchant.request.put(origin + '/api/v1/conversations/policies', {
          headers,
          data: {
            expected_version: policy.version,
            rules: { ...policy.rules, automatic_sales: false },
          },
        })
      ).status()
    ).toBe(200);
    const cid = new URL(page.url()).searchParams.get('conversation_id');
    const detail = await (await page.request.get('/api/v1/conversations/' + cid)).json();
    const neg = detail.negotiations[0];
    const guestCSRF = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    expect(
      (
        await page.request.post('/api/v1/conversations/negotiations/' + neg.id + '/evaluate', {
          headers: { Origin: origin, 'X-CSRF-Token': guestCSRF },
          data: {
            client_id: randomUUID(),
            expected_epoch: neg.epoch,
            policy_token: neg.policy_token,
            bid_total_minor: 900000,
          },
        })
      ).status()
    ).toBe(409);
    expect(
      (
        await merchant.request.patch(origin + '/api/v1/store/update/' + store.store_id, {
          headers,
          data: { accepting_orders: false },
        })
      ).status()
    ).toBe(200);
    await page.goto('/store/' + store.store_id);
    await expect(availability).toContainText('Online orders are paused');
    await expect(availability).toContainText('Physical store closed now');
  } finally {
    await merchant.close();
  }
});
