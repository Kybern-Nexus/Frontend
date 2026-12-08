import { expect, test } from '@playwright/test';
import { bookedOrder } from './fixtures/courier-order';
const id = '11111111-1111-4111-8111-111111111111';
const reference = 'MP-DEMO-123';
const order = {
  id,
  reference,
  status: 'unpaid',
  payment_status: 'not_started',
  payment_total_minor: null,
  buyer_taxes_minor: null,
  message: 'Awaiting payment',
  recovery_required: false,
  stock_secured: false,
  reservations: [],
  created_at: '2026-12-05T08:00:00Z',
  expires_at: '2099-12-05T08:00:00Z',
  retention_expires_at: null,
  snapshot: {
    store_name: 'Synthetic store',
    merchandise_subtotal_minor: 100000,
    fulfilment_fee_minor: 0,
    known_total_minor: 100000,
    fulfilment: { method: 'pickup', terms: { address: 'Akure' } },
    items: [
      {
        key: 'demo',
        product_id: 'product',
        product_name: 'Synthetic lotion',
        variant_name: 'Standard',
        quantity: '1',
        unit_name: 'item',
        total_minor: 100000,
      },
    ],
  },
};
test('reference detail uses immutable order ID for availability and cancellation', async ({
  page,
}) => {
  const posted: string[] = [];
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/v1/auth/csrf') return route.fulfill({ json: { csrf_token: 'synthetic' } });
    if (route.request().method() === 'POST') {
      posted.push(path);
      if (path === `/api/v1/commerce/orders/${id}/validate`)
        return route.fulfill({ json: { status: 'valid', message: 'Selections available' } });
      if (path === `/api/v1/commerce/orders/${id}/cancel`)
        return route.fulfill({ json: { ...order, status: 'cancelled' } });
      throw new Error('Unexpected financial URL');
    }
    if (path === `/api/v1/commerce/orders/${reference}`) return route.fulfill({ json: order });
    return route.fulfill({ json: { items: [] } });
  });
  await page.goto('/order');
  await page.getByRole('button', { name: 'Check order availability', exact: true }).click();
  await expect(page.getByText('Selections available', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Cancel this unpaid order' }).check();
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  await expect
    .poll(() => posted)
    .toEqual([`/api/v1/commerce/orders/${id}/validate`, `/api/v1/commerce/orders/${id}/cancel`]);
});
test('review reference resolves before eligibility and review submission', async ({ page }) => {
  const reads: string[] = [];
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    reads.push(path);
    if (path === `/api/v1/commerce/orders/${reference}`) return route.fulfill({ json: { id } });
    if (path === `/api/v1/reviews/purchases/${id}/eligibility`)
      return route.fulfill({ json: { store_id: 'store', products: [], reviews: [] } });
    if (path === '/api/v1/auth/csrf') return route.fulfill({ json: { csrf_token: 'synthetic' } });
    if (
      path === `/api/v1/reviews/purchases/${id}/store/store` &&
      route.request().method() === 'POST'
    )
      return route.fulfill({ status: 201, json: { id: 'new-review' } });
    throw new Error('Unexpected review URL');
  });
  await page.goto('/reviews');
  await expect(page.getByText('Your store experience', { exact: true })).toBeVisible();
  expect(reads).toContain(`/api/v1/reviews/purchases/${id}/eligibility`);
  expect(reads).not.toContain(`/api/v1/reviews/purchases/${reference}/eligibility`);
  await page.getByRole('radio', { name: '5', exact: true }).check();
  await page.getByLabel('Your feedback').fill('Helpful service and accurate product.');
  await page.getByRole('checkbox', { name: 'I understand this feedback will be public.' }).check();
  await page.getByRole('button', { name: 'Publish review', exact: true }).click();
  await expect.poll(() => reads.includes(`/api/v1/reviews/purchases/${id}/store/store`)).toBe(true);
});
test('merchant opening a thread posts its read cursor', async ({ page }) => {
  let marked = 0;
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/v1/store/store')
      return route.fulfill({ json: { data: { id: 'store', store_name: 'Synthetic store' } } });
    if (path === '/api/v1/conversations')
      return route.fulfill({
        json: {
          items: [
            {
              id: 'thread',
              store_id: 'store',
              buyer_id: 'buyer',
              store_name: 'Synthetic store',
              buyer_name: 'Synthetic customer',
              unread: true,
              unread_messages_count: 1,
              created_at: '2026-12-05T08:00:00Z',
            },
          ],
        },
      });
    if (path === '/api/v1/conversations/thread')
      return route.fulfill({
        json: {
          id: 'thread',
          store_id: 'store',
          buyer_id: 'buyer',
          store_name: 'Synthetic store',
          buyer_name: 'Synthetic customer',
          viewer: 'seller',
          store_availability: { merchant_presence: 'available', accepting_orders: true },
          messages: [],
          negotiations: [],
        },
      });
    if (path === '/api/v1/conversations/thread/read') {
      marked++;
      return route.fulfill({ json: { last_read_version: 1 } });
    }
    if (path === '/api/v1/auth/csrf') return route.fulfill({ json: { csrf_token: 'synthetic' } });
    return route.fulfill({ json: { items: [] } });
  });
  await page.goto('/merchant-unread');
  await page.getByRole('button', { name: /Synthetic customer/ }).click();
  await expect.poll(() => marked).toBe(1);
});
test('shared select menu remains accessible inside a native modal', async ({ page }) => {
  await page.goto('/dialog-select');
  await page.getByRole('button', { name: 'Open selection' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delivery settings' });
  await dialog.getByRole('combobox', { name: /Delivery method/ }).click();
  await page.getByRole('option', { name: 'MartsPlaza delivery', exact: true }).click();
  await expect(dialog.getByLabel('Selected method')).toHaveText('delivery');
  await expect(dialog).toBeVisible();
});

test('buyer order retains courier milestones and receipt policy after merging tracking work', async ({
  page,
}) => {
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === `/api/v1/commerce/orders/${reference}`)
      return route.fulfill({
        json: {
          ...order,
          status: 'paid',
          payment_status: 'confirmed',
          stock_secured: true,
          snapshot: { ...order.snapshot, fulfilment: { method: 'delivery', terms: {} } },
          fulfilment_tracking: {
            ...bookedOrder.tracking,
            state: 'dispatched',
            actions: [],
            courier_booking: null,
            carrier_delivery_reported: true,
            timeline: [
              {
                kind: 'carrier_delivered',
                source: 'carrier_reported',
                occurred_at: '2026-12-06T08:00:00Z',
              },
            ],
          },
          shipping_tracking: [
            {
              id: 'internal-parcel',
              courier_name: 'Example Courier',
              courier_status: 'Carrier reports delivery',
              shipment_status: 'completed',
              tracking_reference: 'TRACK-A',
              tracking_url: 'https://courier.example/track/ABC',
              courier_phone: '+2348012345678',
              courier_email: 'support@example.com',
              checked_at: '2026-12-06T08:00:00Z',
            },
          ],
        },
      });
    return route.fulfill({ json: { items: [] } });
  });
  await page.goto('/order');
  await expect(page.getByText('Courier marked delivered', { exact: true })).toBeVisible();
  await expect(page.getByText(/payment has not been released by this update/)).toBeVisible();
  const milestones = page.getByRole('list', { name: 'Courier delivery milestones' });
  await expect(milestones.locator('[aria-current="step"]')).toContainText('Delivered');
  const tracking = page.getByRole('link', { name: 'Track with courier' });
  await expect(tracking).toHaveAttribute('href', 'https://courier.example/track/ABC');
  await expect(tracking).toHaveAttribute('referrerpolicy', 'no-referrer');
  await expect(page.getByRole('link', { name: '+2348012345678' })).toHaveAttribute(
    'href',
    'tel:+2348012345678'
  );
  await expect(page.getByText(/internal-parcel/)).toHaveCount(0);
});

test('waiver expiry and outstanding commission rebate never claim available cash', async ({
  page,
}) => {
  await page.route('**/api/v1/commerce/merchant-benefits', (route) =>
    route.fulfill({
      json: {
        status: 'waiver_active',
        waiver_ends_at: '2027-01-01T12:00:00Z',
        rebates: { pending_minor: '50000', review_minor: '0', automatic_payment_enabled: false },
      },
    })
  );
  await page.goto('/merchant-benefits');
  const card = page.getByRole('region', { name: 'Launch commission benefit' });
  await expect(card.getByText(/30-day MartsPlaza commission waiver is active/)).toBeVisible();
  await expect(card.getByText(/rebate awaiting provider credit: ₦500.00/)).toBeVisible();
  await expect(
    card.getByText(/not additional available proceeds or a confirmed payment/)
  ).toBeVisible();
  await expect(card.getByText(/Payments and billing are not available yet/)).toHaveCount(0);
  await expect(card.getByText(/rebate under review/)).toHaveCount(0);
});

test('unavailable eligibility never displays an invented waiver', async ({ page }) => {
  await page.route('**/api/v1/commerce/merchant-benefits', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Unavailable' } })
  );
  await page.goto('/merchant-benefits');
  await expect(page.getByRole('alert')).toContainText(
    'Your commission benefit could not be confirmed'
  );
  await expect(page.getByText(/waiver is active/)).toHaveCount(0);
});

test('support uses native staff authentication and never marketplace refresh', async ({ page }) => {
  let authenticated = false;
  let failLogout = true;
  const loginBodies: unknown[] = [];
  const unexpected: string[] = [];
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/v1/admin/auth/csrf')
      return route.fulfill({ json: { csrf_token: 'staff-csrf' } });
    if (path === '/api/v1/admin/auth/session')
      return authenticated
        ? route.fulfill({ json: { user: { id: 'synthetic-staff' } } })
        : route.fulfill({ status: 401, json: { detail: 'Admin authentication required' } });
    if (path === '/api/v1/admin/auth/login') {
      expect(request.headers()['x-csrf-token']).toBe('staff-csrf');
      loginBodies.push(request.postDataJSON());
      authenticated = true;
      return route.fulfill({ json: { user: { id: 'synthetic-staff' } } });
    }
    if (path === '/api/v1/admin/auth/logout') {
      if (failLogout)
        return route.fulfill({ status: 503, json: { detail: 'Synthetic unavailable' } });
      authenticated = false;
      return route.fulfill({ json: { logged_out: true } });
    }
    unexpected.push(path);
    return route.fulfill({ status: 401, json: { detail: 'Unexpected request' } });
  });
  await page.goto('/staff-native');
  await page.getByLabel('Staff email').fill('operator@example.test');
  await page.getByLabel('Password', { exact: true }).fill('  synthetic password  ');
  await page.getByRole('button', { name: 'Sign in to support' }).click();
  await expect(page.getByRole('heading', { name: 'Assigned support workspace' })).toBeVisible();
  expect(loginBodies).toEqual([
    { email: 'operator@example.test', password: '  synthetic password  ' },
  ]);
  await page.getByRole('button', { name: 'Sign out of support' }).click();
  await expect(page.getByRole('alert')).toContainText('Sign-out could not be confirmed');
  await expect(page.getByRole('heading', { name: 'Assigned support workspace' })).toBeVisible();
  failLogout = false;
  await page.getByRole('button', { name: 'Sign out of support' }).click();
  await expect(page.getByRole('button', { name: 'Sign in to support' })).toBeVisible();
  expect(unexpected).toEqual([]);
});

test('confirmed bank with a financial hold offers review help rather than another verification task', async ({
  page,
}) => {
  await page.route('**/api/v1/commerce/payouts/eligibility', (r) =>
    r.fulfill({
      json: {
        store_name: 'Example Shop',
        status: 'review_required',
        withdrawals_enabled: false,
        bank_setup_available: true,
        profile_ready: true,
        verification_available: true,
        bank: {
          id: 'private-bank-record',
          state: 'confirmed',
          current: true,
          expired: false,
          owner_type: 'individual',
          account_name: 'Example Seller',
          account_last_four: '1234',
          bank_name: 'Example Bank',
        },
        message: 'Financial reconciliation required',
      },
    })
  );
  await page.route('**/api/v1/commerce/payouts/setup/banks', (r) =>
    r.fulfill({ json: { banks: [] } })
  );
  await page.goto('/merchant-verification');
  await expect(page.getByText('Details confirmed', { exact: true })).toBeVisible();
  await expect(page.getByText('Financial review', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Contact MartsPlaza support' })).toHaveAttribute(
    'href',
    /^mailto:support@martsplaza.com\?subject=/
  );
  await expect(
    page.getByText(/You do not need to complete another identity or business/)
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check review status' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('private-bank-record');
  await expect(page.locator('body')).not.toContainText('2 of 3 complete');
});
