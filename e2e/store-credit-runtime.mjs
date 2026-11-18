// Launched only by the isolated backend fixture with synthetic sessions.
import { chromium, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const input = JSON.parse(readFileSync(0, 'utf8'));
const origin = 'http://127.0.0.1:3011';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addCookies([
    {
      name: input.cookieName,
      value: input.access,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  const page = await context.newPage();
  await page.goto(`${origin}/orders/${input.order}`);
  await page.getByRole('checkbox', { name: /I choose this amount as credit owed/ }).check();
  await page.getByRole('button', { name: 'Accept same-store credit', exact: true }).click();
  await expect(page.getByText(/Seller credit issued separately:/)).toBeVisible();
  const csrf = (await (await context.request.get(origin + '/api/v1/auth/csrf')).json()).csrf_token;
  const cart = await (await context.request.get(origin + '/api/v1/commerce/cart')).json();
  const added = await context.request.put(origin + '/api/v1/commerce/cart/items', {
    headers: { Origin: origin, 'X-CSRF-Token': csrf },
    data: { ...input.selection, expected_revision: cart.revision },
  });
  expect(added.ok(), await added.text()).toBe(true);
  await page.goto(origin + '/cart');
  await expect(
    page.getByRole('heading', { name: `Credit owed by ${input.storeName}`, exact: true })
  ).toBeVisible();
  await page.getByLabel('Credit to use (₦)', { exact: true }).fill('200');
  await page
    .getByRole('button', { name: 'Use this credit in checkout review', exact: true })
    .click();
  await page
    .getByLabel(`Fulfilment for ${input.storeName}`, { exact: true })
    .selectOption('pickup');
  const waiting = page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/commerce/cart/checkouts')
  );
  await page
    .getByRole('button', { name: `Review checkout from ${input.storeName}`, exact: true })
    .click();
  const review = await (await waiting).json();
  expect(review.snapshot.store_credit.amount_minor).toBe(20000);
  expect(review.snapshot.goods_subtotal_minor).toBe(1000000);
  expect(review.snapshot.merchandise_subtotal_minor).toBe(980000);
  await expect(page.getByText('Same-store refund credit', { exact: true })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(input.selection.product_id);
  await expect(page.locator('main')).not.toContainText(input.store);
  await page.screenshot({
    path: `${input.artifacts}/store-credit-390.png`,
    fullPage: true,
  });
  await page
    .getByRole('checkbox', { name: 'I understand this order will be unpaid.', exact: true })
    .check();
  await page.getByRole('button', { name: 'Create unpaid order', exact: true }).click();
  await expect(page).toHaveURL(/\/orders\//);
  const reserved = await (
    await context.request.get(`${origin}/api/v1/commerce/store-credit/stores/${input.store}`)
  ).json();
  expect(reserved.available_minor).toBe(0);
  await page.getByRole('checkbox', { name: 'Cancel this unpaid order', exact: true }).check();
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Cancel this unpaid order', exact: true })
  ).toHaveCount(0);
  const released = await (
    await context.request.get(`${origin}/api/v1/commerce/store-credit/stores/${input.store}`)
  ).json();
  expect(released.available_minor).toBe(20000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
  await page.screenshot({
    path: `${input.artifacts}/store-credit-1440.png`,
    fullPage: true,
  });
  console.log(
    'Passed: real-cookie/API credit acceptance, checkout cash split, reservation and cancellation release; 390px/1440px.'
  );
  await context.close();
  const merchant = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await merchant.addCookies([
    {
      name: input.cookieName,
      value: input.merchantAccess,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  const merchantPage = await merchant.newPage();
  await merchantPage.goto(origin + '/seller/payouts');
  const debt = merchantPage.getByRole('region', { name: 'Outstanding buyer refunds' });
  await expect(debt).toBeVisible();
  await expect(debt).toContainText('Same-store credit still owed: ₦200.00');
  await expect(debt).toContainText('Pending wallet refunds: ₦0.00');
  await expect(merchantPage.locator('main')).not.toContainText(input.store);
  for (const width of [390, 1440]) {
    await merchantPage.setViewportSize({ width, height: 1000 });
    await merchantPage.evaluate(() => window.scrollTo(0, 0));
    await merchantPage.screenshot({
      path: `${input.artifacts}/seller-refund-obligations-${width}.png`,
      fullPage: true,
    });
  }
  console.log(
    'Passed: merchant refund liability display against real cookie/API data at 390px/1440px.'
  );
  await merchant.close();
} finally {
  await browser.close();
}
