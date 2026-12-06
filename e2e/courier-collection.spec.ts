import { expect, test } from '@playwright/test';
import { bookedOrder, courierOrder } from './fixtures/courier-order';

test('booking and actual collection are separate actions and neither offers a delivery OTP', async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route('**/api/v1/auth/csrf', (route) =>
    route.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/fulfilments/merchant/internal-order/*', async (route) => {
    const action = route.request().url().split('/').at(-1)!;
    const body = route.request().postDataJSON();
    calls.push(action);
    if (action === 'ship') {
      expect(body).not.toHaveProperty('handed_to_carrier');
      await route.fulfill({ json: bookedOrder });
    } else if (action === 'dispatch') {
      expect(body.handed_to_carrier).toBe(true);
      expect(body).not.toHaveProperty('carrier');
      expect(body).not.toHaveProperty('tracking_reference');
      await route.fulfill({
        json: {
          ...bookedOrder,
          tracking: { ...bookedOrder.tracking, state: 'dispatched', revision: 2, actions: [] },
        },
      });
    } else throw new Error('Unexpected handover action');
  });
  await page.goto('/courier-collection');
  await expect(
    page.getByRole('button', { name: 'Book MartsPlaza courier', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Confirm courier collection', exact: true })
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Get handover code' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Verify handover', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Book MartsPlaza courier', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Merchant view' }).getByText('Courier booked', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Merchant view' }).getByText(/Parcel 2.*TRACK-B/)
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Book MartsPlaza courier', exact: true })
  ).toHaveCount(0);
  const confirm = page.getByRole('button', { name: 'Confirm courier collection', exact: true });
  await confirm.click();
  expect(calls).toEqual(['ship']); // Native required confirmation blocks submission.
  await page.getByRole('checkbox', { name: /I handed the listed parcels/ }).check();
  await confirm.click();
  await expect(
    page.getByText(
      'Courier collection is recorded. Buyer handover and receipt confirmation are separate.'
    )
  ).toBeVisible();
  expect(calls).toEqual(['ship', 'dispatch']);
  await expect(page.getByText(/handover verified/i)).toHaveCount(0);
  await expect(page.getByText(/internal-order|internal-scope/)).toHaveCount(0);
});

test('an uncertain booking keeps the error visible and never offers collection', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/csrf', (route) =>
    route.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/fulfilments/merchant/internal-order/ship', (route) =>
    route.fulfill({
      status: 409,
      json: { detail: 'The courier booking needs review. Do not book it again.' },
    })
  );
  await page.goto('/courier-collection');
  await page.getByRole('button', { name: 'Book MartsPlaza courier', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('The courier booking needs review.');
  await expect(
    page.getByRole('button', { name: 'Confirm courier collection', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Merchant view' }).getByText('Courier booked', { exact: true })
  ).toHaveCount(0);
});

test('carrier collection and parcel documents stay distinct from buyer handover', async ({
  page,
}) => {
  await page.goto('/courier-collection?carrier=1');
  const merchant = page.getByRole('region', { name: 'Merchant view' });
  await expect(
    merchant.getByText(
      'Courier tracking reports collection has started. Check each parcel’s progress below.'
    )
  ).toBeVisible();
  await expect(
    merchant.getByText('The seller recorded handing the parcels to the courier.')
  ).toHaveCount(0);
  await expect(merchant.getByRole('list', { name: 'Parcel 1 contents' })).toContainText('Rice');
  const waybill = merchant.getByRole('link', { name: 'Open waybill for parcel 1' });
  await expect(waybill).toHaveAttribute(
    'href',
    '/api/v1/commerce/shipping/bookings/internal-parcel/waybill'
  );
  await expect(waybill).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(
    page.getByRole('region', { name: 'Buyer view' }).getByRole('link', { name: /Open waybill/ })
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Verify handover', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Get handover code' })).toHaveCount(0);
  await expect(page.getByText(/internal-parcel/)).toHaveCount(0);
});

test('confirmed courier cancellation preserves parcel history without collection or handover actions', async ({
  page,
}) => {
  await page.goto('/courier-collection?cancelled=1');
  for (const name of ['Merchant view', 'Buyer view']) {
    const view = page.getByRole('region', { name });
    await expect(view.getByText('Courier booking canceled', { exact: true })).toBeVisible();
    await expect(view.getByText(/Parcel 1.*Cancelled/)).toBeVisible();
    await expect(view.getByText(/Parcel 2.*Cancelled/)).toBeVisible();
    await expect(view.getByText('Courier booking needs review', { exact: true })).toHaveCount(0);
    await expect(view.getByRole('link', { name: /waybill/ })).toHaveCount(0);
  }
  await expect(
    page.getByRole('button', {
      name: /Book MartsPlaza courier|Confirm courier collection|Get handover code|Verify handover/,
    })
  ).toHaveCount(0);
  await expect(page.getByText(/internal-order|internal-scope/)).toHaveCount(0);
});

test('courier delivery enables explicit buyer receipt without a code or local countdown', async ({
  page,
}) => {
  let confirmations = 0;
  await page.route('**/api/v1/auth/csrf', (route) =>
    route.fulfill({ json: { csrf_token: 'synthetic-csrf' } })
  );
  await page.route('**/api/v1/commerce/orders/internal-order/receipt', async (route) => {
    confirmations += 1;
    expect(route.request().postDataJSON().items).toEqual([
      { item_id: 'internal-item', quantity: '2' },
    ]);
    await route.fulfill({ json: {} });
  });
  await page.goto('/carrier-receipt');
  await expect(page.getByText(/Your courier marked this order delivered/)).toBeVisible();
  await expect(page.getByText(/seller may request payment release/)).toBeVisible();
  await expect(page.getByText(/allow 24 hours/)).toBeVisible();
  await expect(page.getByText(/Receipt confirmation review due/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Get handover code' })).toHaveCount(0);
  const confirm = page.getByRole('button', { name: 'Confirm selected item receipt' });
  await expect(confirm).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Received Rice · Standard · kg' }).check();
  await page.getByRole('checkbox', { name: /I physically received and checked/ }).check();
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(
    page.getByText('Receipt confirmation recorded for the selected items.')
  ).toBeVisible();
  expect(confirmations).toBe(1);
  await expect(page.getByRole('button', { name: 'Confirm selected item receipt' })).toHaveCount(0);
  await expect(page.getByText(/internal-item|internal-order/)).toHaveCount(0);
});
