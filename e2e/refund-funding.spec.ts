import { expect, test } from '@playwright/test';

// The actual component/transport run in a browser; provider responses are explicit fixtures.
const root = '/api/v1/commerce/refund-funding';
const quote = {
  reference: 'MF-public-funding',
  state: 'quoted',
  amount_minor: 20000,
  fee_minor: 75,
  total_debit_minor: 20075,
  quote_version: 'a'.repeat(64),
  expires_at: new Date(Date.now() + 600000).toISOString(),
  confirmation_required: true,
  message: null,
};
const item = {
  refund_reference: 'MR-public-refund',
  order_reference: 'MP-2026-REFUND',
  store_name: 'Example Store',
  pending_minor: 20000,
  store_credit_accepted: false,
  funding: null as typeof quote | null,
};

test('merchant reviews the exact fee and confirms once without claiming buyer credit', async ({
  page,
}) => {
  let current = { ...item };
  let submissions = 0;
  await page.route('**/api/v1/auth/csrf', (r) =>
    r.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/refund-funding**', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.fulfill({ json: { items: [current] } });
    expect(request.headers()['x-csrf-token']).toBe('synthetic-csrf');
    if (request.url().endsWith('/quotes')) {
      expect(request.postDataJSON().expected_minor).toBe(20000);
      current = { ...item, funding: quote };
      return route.fulfill({ json: quote });
    }
    expect(request.postDataJSON()).toEqual({ quote_version: 'a'.repeat(64), acknowledged: true });
    submissions++;
    current = { ...item, funding: { ...quote, state: 'confirmed', confirmation_required: false } };
    return route.fulfill({ json: current.funding });
  });
  await page.goto('/refund-funding');
  await page.getByRole('button', { name: 'Review refund payment', exact: true }).click();
  await expect(
    page.getByText(/Buyer receives:.*200\.00.*Transfer fee:.*0\.75.*200\.75/)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Confirm refund payment', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('200.75');
  await dialog.getByRole('button', { name: 'Pay refund balance', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText('Transfer is processing. Buyer credit is not yet confirmed.')
  ).toBeVisible();
  await expect(page.getByText('Refund balance reached the buyer wallet.')).toHaveCount(0);
  expect(submissions).toBe(1);
  await expect(page.locator('body')).not.toContainText('synthetic-merchant');
});

test('rejected confirmation remains visible and never reports payment success', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/csrf', (r) =>
    r.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/refund-funding**', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { items: [{ ...item, funding: quote }] } })
      : route.fulfill({
          status: 409,
          json: {
            detail: 'Insufficient eligible available proceeds for this refund and its transfer fee',
          },
        })
  );
  await page.goto('/refund-funding');
  await page.getByRole('button', { name: 'Confirm refund payment', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Pay refund balance', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Insufficient eligible available proceeds');
  await expect(dialog).toBeVisible();
  await expect(page.getByText('Refund balance reached the buyer wallet.')).toHaveCount(0);
});

test('accepted store credit cannot be converted into another cash payment', async ({ page }) => {
  await page.route('**' + root, (r) =>
    r.fulfill({ json: { items: [{ ...item, pending_minor: 0, store_credit_accepted: true }] } })
  );
  await page.goto('/refund-funding');
  await expect(page.getByText(/covered by accepted store credit/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Review refund payment', exact: true })
  ).toHaveCount(0);
});

test('verification is refreshed before a merchant can prepare a refund payment', async ({
  page,
}) => {
  let reads = 0;
  await page.route('**' + root, (r) => {
    reads++;
    return r.fulfill({
      json: {
        items: [
          {
            ...item,
            ready_for_funding: reads > 1,
            verification_state: reads > 1 ? 'partial' : 'reading',
          },
        ],
      },
    });
  });
  await page.goto('/refund-funding');
  await expect(
    page.getByText('Verifying the refund’s payment history before preparing a transfer.')
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Review refund payment', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Review refund payment', exact: true })
  ).toBeVisible({ timeout: 12000 });
});

test('a refund needing review never offers a fresh payment', async ({ page }) => {
  await page.route('**' + root, (r) =>
    r.fulfill({
      json: { items: [{ ...item, ready_for_funding: false, verification_state: 'review' }] },
    })
  );
  await page.goto('/refund-funding');
  await expect(
    page.getByText('This refund needs review before a payment can be prepared.')
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Review refund payment', exact: true })
  ).toHaveCount(0);
});

test('buyer can review voluntary deductions for an approved refund needing seller funding', async ({
  page,
}) => {
  const version = 'a'.repeat(8) + '-aaaa-4aaa-8aaa-' + 'a'.repeat(12);
  let confirmed = false;
  let posts = 0;
  await page.route('**/api/v1/auth/csrf', (r) =>
    r.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/orders/synthetic-order/refunds**', (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({
        source_kind: 'dispute',
        source_id: 'synthetic-case',
        version,
        acknowledged: true,
      });
      posts++;
      confirmed = true;
      return route.fulfill({ json: { confirmed: true, version } });
    }
    return route.fulfill({
      json: {
        sources: [
          {
            source_kind: 'dispute',
            source_id: 'synthetic-case',
            version,
            eligible: false,
            seller_funding_eligible: true,
            fee_confirmation_required: !confirmed,
            effective_deduction_percent: '7.00',
            gross_minor: 1000000,
            amount_minor: 930000,
            retained_provider_fee_minor: 20000,
            retained_commission_minor: 50000,
          },
        ],
        operations: [],
        stock_outcomes: [],
        store_credit_restored_minor: 0,
        wallet_refunds_available: true,
        wallet_refunds: [
          {
            reference: 'MR-public-refund',
            expected_minor: 930000,
            credited_minor: 0,
            pending_minor: 930000,
            store_credit_issued_minor: 0,
            store_credit_offer_minor: 0,
          },
        ],
      },
    });
  });
  await page.goto('/buyer-refund');
  const review = page.getByRole('region', { name: 'Review refund deductions' });
  await expect(review).toBeVisible();
  await expect(review).toContainText('9,300.00');
  await expect(review.getByRole('button', { name: 'Confirm refund breakdown' })).toBeDisabled();
  await review.getByRole('checkbox').check();
  await review.getByRole('button', { name: 'Confirm refund breakdown' }).click();
  await expect(review).toHaveCount(0);
  await expect(
    page.getByText(/Confirmed wallet credit:.*0\.00.*Still pending:.*9,300\.00/)
  ).toBeVisible();
  expect(posts).toBe(1);
});

test('unapproved refund sources cannot request fee consent', async ({ page }) => {
  await page.route('**/api/v1/commerce/orders/synthetic-order/refunds', (r) =>
    r.fulfill({
      json: {
        sources: [
          { eligible: false, seller_funding_eligible: false, fee_confirmation_required: true },
        ],
        operations: [],
        stock_outcomes: [],
        store_credit_restored_minor: 0,
        wallet_refunds_available: true,
        wallet_refunds: [],
      },
    })
  );
  await page.goto('/buyer-refund');
  await expect(page.getByRole('region', { name: 'Refund progress' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm refund breakdown' })).toHaveCount(0);
});

test('courier cancellation checks are explained without offering premature refund confirmation', async ({
  page,
}) => {
  await page.route('**/api/v1/commerce/orders/synthetic-order/refunds', (route) =>
    route.fulfill({
      json: {
        sources: [
          {
            eligible: false,
            fee_confirmation_required: true,
            blockers: ['courier_cancellation_pending'],
          },
        ],
        operations: [],
        stock_outcomes: [],
        store_credit_restored_minor: 0,
        wallet_refunds_available: true,
        wallet_refunds: [],
      },
    })
  );
  await page.goto('/buyer-refund');
  await expect(page.getByRole('status')).toContainText(
    'This refund is waiting for courier cancellation checks'
  );
  await expect(page.getByRole('button', { name: 'Confirm refund breakdown' })).toHaveCount(0);
});
