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
    page.getByRole('main').getByRole('alert').filter({ hasText: 'Email or password is incorrect.' })
  ).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Synthetic unauthorized principal');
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

test('Google email collisions explain password access without promising automatic account linking', async ({
  page,
}) => {
  await page.goto('/login?error=account_link_required');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('existing password');
  await expect(page.getByRole('link', { name: 'Forgot password?', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('account_link_required');
});

test('untrusted OAuth error text never becomes visible provider details', async ({ page }) => {
  const marker = 'synthetic-private-provider-detail';
  await page.goto(`/login?error=${encodeURIComponent(marker)}`);
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Google sign-in could not be completed.'
  );
  await expect(page.getByRole('main')).not.toContainText(marker);
});

test('failed callback session completion returns to login with a fixed incomplete message', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill({ status: 503, json: { detail: 'synthetic-private-provider-detail' } })
  );
  await page.goto('/callback?access_token=synthetic-private-provider-detail');
  await expect(page).toHaveURL('http://127.0.0.1:3011/login?error=sign_in_incomplete');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Your sign-in wasn’t completed.'
  );
  await expect(page.getByRole('main')).not.toContainText('synthetic-private-provider-detail');
});

test('product sharing reports clipboard failures, rejects external media and preserves offer labels on mobile', async ({
  page,
}) => {
  const productId = '11111111-1111-4111-8111-111111111111';
  const variantId = '22222222-2222-4222-8222-222222222222';
  const unitId = '33333333-3333-4333-8333-333333333333';
  const storeId = '44444444-4444-4444-8444-444444444444';
  const untrustedRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('untrusted-media.example')) untrustedRequests.push(request.url());
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException('Denied', 'NotAllowedError');
        },
      },
    });
  });
  await page.route('**/api/v1/discovery/products?**', (route) =>
    route.fulfill({
      json: {
        personalized: false,
        items: [
          {
            id: productId,
            name: 'Synthetic reviewed product',
            description: 'A merchant supplied product description. '.repeat(8),
            category: 'Fashion',
            quantity_kind: 'count',
            base_unit: 'item',
            price_basis_quantity: '1',
            asking_price_minor: 100000,
            negotiable: true,
            image_url: 'https://untrusted-media.example/product.png',
            images: [],
            store: {
              id: storeId,
              name: 'Synthetic reviewed store',
              location: 'Lagos',
              accepting_orders: true,
              logo_url: 'https://untrusted-media.example/logo.png',
            },
            variants: [
              {
                id: variantId,
                available: true,
                asking_price_minor: 100000,
                attributes: { size: 'Medium' },
                units: [
                  {
                    id: unitId,
                    name: 'item',
                    minimum_quantity: '1',
                    minimum_order_quantity: '1',
                    increment: '1',
                    base_units_per_unit: '1',
                    available: true,
                  },
                ],
              },
            ],
          },
        ],
      },
    })
  );
  await page.route('**/api/v1/catalog/products/*/quote?**', (route) =>
    route.fulfill({ json: { total_minor: 100000, stock_secured: false } })
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/');
  const card = page.getByRole('article', {
    name: 'Product post from Synthetic reviewed store',
    exact: true,
  });
  await expect(card).toBeVisible();
  await expect(card.getByText('Product photo unavailable', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'see more', exact: true }).click();
  await expect(card.getByRole('button', { name: 'see less', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  const share = card.getByRole('button', { name: 'Share Synthetic reviewed product', exact: true });
  await share.click();
  const dialog = page.getByRole('dialog', { name: 'Share this product', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Or copy product link', { exact: true })).toHaveValue(
    `http://127.0.0.1:3011/product/${productId}`
  );
  await dialog.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('could not be copied');
  await expect(dialog.getByText('Copied!', { exact: true })).toHaveCount(0);
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(share).toBeFocused();
  await card
    .getByRole('button', { name: 'Talk price for Synthetic reviewed product', exact: true })
    .click();
  const offer = page.getByRole('dialog', { name: 'Make an Offer', exact: true });
  await expect(offer.getByLabel('Total offer for 1 item', { exact: true })).toBeVisible();
  await expect(offer.getByLabel('Message (optional)', { exact: true })).toHaveAttribute(
    'maxlength',
    '3000'
  );
  expect(untrustedRequests).toEqual([]);
});

test('existing password users explicitly confirm before connecting Google', async ({ page }) => {
  let connected = false;
  await page.route('**/api/v1/auth/google/link/pending', (route) =>
    route.fulfill({
      json: { pending: true, email: 'buyer@example.test', expires_at: '2030-01-01T00:10:00Z' },
    })
  );
  await page.route('**/api/v1/auth/google/link/complete', (route) => {
    const body = route.request().postDataJSON();
    expect(body).toEqual({
      email: 'buyer@example.test',
      password: 'SyntheticPassword!123',
      acknowledged: true,
    });
    connected = true;
    return route.fulfill({ json: { connected: true } });
  });
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill(
      connected
        ? {
            json: {
              user_data: {
                id: '11111111-1111-4111-8111-111111111111',
                email: 'buyer@example.test',
                first_name: 'Customer',
                last_name: 'Example',
                role: 'BUYER',
              },
            },
          }
        : { status: 401, json: { detail: 'Authentication required' } }
    )
  );
  await page.goto('/login?error=account_link_required');
  await expect(page.getByRole('heading', { name: 'Connect Google.' })).toBeVisible();
  expect(connected).toBe(false);
  await page.getByLabel('MartsPlaza password', { exact: true }).fill('SyntheticPassword!123');
  await page.getByRole('button', { name: 'Sign in and connect Google', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  expect(connected).toBe(true);
});

test('Google connection password errors stay private and cancellation restores normal sign-in', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/google/link/pending', (route) =>
    route.fulfill({ json: { pending: true, email: 'buyer@example.test' } })
  );
  await page.route('**/api/v1/auth/google/link/complete', (route) =>
    route.fulfill({ status: 401, json: { detail: 'synthetic-private-provider-detail' } })
  );
  await page.route('**/api/v1/auth/google/link/cancel', (route) =>
    route.fulfill({ json: { cancelled: true } })
  );
  await page.goto('/login?error=account_link_required');
  await page.getByLabel('MartsPlaza password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in and connect Google', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Password confirmation failed'
  );
  await expect(page.getByRole('main')).not.toContainText('synthetic-private-provider-detail');
  await page.getByRole('button', { name: 'Cancel and use password sign-in' }).click();
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
});

test('real frontend proxy forwards both Google-link cookie variants and keeps images credential-free', async ({
  request,
}) => {
  const { createServer } = await import('node:http');
  const server = createServer((incoming, response) => {
    if (incoming.url?.startsWith('/api/v1/media/public/')) {
      expect(incoming.headers.cookie).toBeUndefined();
      response.writeHead(200, {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=3600',
      });
      response.end('synthetic-public-image');
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'application/json',
      'Set-Cookie': 'mp_dev_google_link=synthetic-reply; Path=/; HttpOnly; SameSite=Lax',
    });
    response.end(JSON.stringify({ cookie: incoming.headers.cookie ?? '' }));
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(8011, '127.0.0.1', resolve);
  });
  try {
    for (const prefix of ['mp_dev_', '__Host-']) {
      const cookie = `${prefix}google_link=synthetic-link; ${prefix}oauth=synthetic-browser; unrelated_private_cookie=must-not-forward`;
      const result = await request.get('/api/v1/auth/google/link/pending', {
        headers: { Cookie: cookie },
      });
      expect(result.status()).toBe(200);
      const received = (await result.json()).cookie as string;
      expect(received).toContain(`${prefix}google_link=synthetic-link`);
      expect(received).toContain(`${prefix}oauth=synthetic-browser`);
      expect(received).not.toContain('unrelated_private_cookie');
      expect(result.headers()['cache-control']).toBe('no-store, private');
      expect(result.headers()['set-cookie']).toContain('HttpOnly');
    }
    const image = await request.get(
      '/api/v1/media/public/11111111-1111-4111-8111-111111111111/768.webp',
      {
        headers: { Cookie: 'mp_dev_google_link=synthetic-link; mp_dev_access=synthetic-access' },
      }
    );
    expect(image.status()).toBe(200);
    expect(image.headers()['cache-control']).toBe('public, max-age=3600');
    expect(image.headers()['set-cookie']).toBeUndefined();
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
