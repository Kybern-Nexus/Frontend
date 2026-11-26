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
